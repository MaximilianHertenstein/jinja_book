// Interaktive Codeblöcke. Alle sind editierbar, Pyodide und Jinja laden erst beim ersten Klick.
//   ```html,jinja            Template ohne Button
//   ```html,jinja,name.html  wie oben, liegt für Python und include als templates/name.html bereit
//   ```html,jinja-execute    Template, das ohne Werte gerendert wird
//   ```python,jinja-render   Werte, mit denen das Template darüber gerendert wird
//   ```python,py-execute     normaler Python-Code
(() => {
  const BASE = 'https://cdn.jsdelivr.net/pyodide/v314.0.8/full/';

  const el = (tag, props) => Object.assign(document.createElement(tag), props);

  let worker;
  let queue = Promise.resolve();

  const rehighlight = (block) => {
    const code = codeOf(block);
    if (code !== block.textContent) block.textContent = code;
    delete block.dataset.highlighted;
    (window.hljs?.highlightElement ?? window.hljs?.highlightBlock)?.(block);
  };

  // Nur Nutzer-Code ab File "<exec>" zeigen, internen Pyodide-Trace abschneiden.
  const cleanError = (err) => {
    const msg = String(err);
    const i = msg.indexOf('File "<exec>"');
    return (i < 0 ? msg : msg.slice(i)).trim();
  };

  // Editierter Code robust lesen: innerText bildet <br>/<div> aus
  // contentEditable-Umbrüchen auf \n ab, textContent würde Zeilen verkleben.
  const codeOf = (block) => block.innerText ?? block.textContent;

  // Läuft per toString() als Blob im Web Worker und darf deshalb nichts von außen verwenden.
  // Im Worker friert eine Endlosschleife die Seite nicht ein und lässt sich beenden.
  const workerMain = (BASE) => {
    // shortcut: Ausgabe endet nach 20.000 Zeichen, sonst flutet print() in Endlosschleifen die Seite.
    const MAX_OUTPUT = 20_000;
    const decoder = new TextDecoder();
    let run, written;

    const write = (bytes) => {
      if (written < MAX_OUTPUT) {
        const text = decoder.decode(bytes, { stream: true });
        written += text.length;
        postMessage({ text: written < MAX_OUTPUT ? text : `${text.trimEnd()}\n… Ausgabe gekürzt` });
      }
      return bytes.length;
    };

    const load = async () => {
      const { loadPyodide } = await import(BASE + 'pyodide.mjs');
      const pyodide = await loadPyodide({ indexURL: BASE });
      await pyodide.loadPackage('jinja2', { messageCallback() {} });
      pyodide.setStdout({ write });
      pyodide.setStderr({ write });
      // Eigene globals, damit Nutzer-Code diese Namen nicht überschreiben kann.
      const globals = pyodide.toPy({});
      pyodide.runPython(`
import sys, traceback, __main__
from pathlib import Path
from jinja2 import Environment, FileSystemLoader
from pyodide.code import eval_code, eval_code_async

folder = Path("templates")
folder.mkdir()
environment = Environment(loader=FileSystemLoader(folder), autoescape=True)

def render(template, code):
    values = {}
    eval_code(code, values)
    try:
        print(environment.from_string(template).render(values).strip("\\n"))
    except Exception as e:
        lines = [f.lineno for f in traceback.extract_tb(e.__traceback__) if f.filename == "<template>"]
        line = getattr(e, "lineno", None) or (lines[-1] if lines else "?")
        return f"{type(e).__name__} in Zeile {line} des Templates: {getattr(e, 'message', None) or e}"

# Gibt bei Fehlern im Template eine Meldung zurück, Fehler im Python-Code werden geworfen.
async def run(code, template, files):
    for name, source in files.to_py().items():
        (folder / name).write_text(source)
    try:
        if template is not None:
            return render(template, code)
        value = await eval_code_async(code, __main__.__dict__)
        if value is not None:
            print(repr(value))
    finally:
        sys.stdout.flush()
`, { globals, filename: 'runner.py' });
      return globals.get('run');
    };

    onmessage = async ({ data }) => {
      try {
        run ??= await load();
      } catch (e) {
        return postMessage({ fatal: String(e) });
      }
      written = 0;
      postMessage({ started: true });
      try {
        const error = await run(data.code, data.template, data.files);
        postMessage({ done: true, error });
      } catch (e) {
        postMessage({ done: true, error: String(e) });
      }
    };
  };

  const startWorker = () => {
    const source = `(${workerMain})(${JSON.stringify(BASE)})`;
    const url = URL.createObjectURL(new Blob([source], { type: 'text/javascript' }));
    return new Worker(url, { type: 'module' });
  };

  // onStart bekommt die Funktion, die diesen Lauf abbricht.
  const execute = (job, out, onStart) => new Promise((resolve) => {
    const status = el('span', { textContent: 'Lädt Python-Umgebung …' });
    out.replaceChildren(status);

    const finish = (error) => {
      status.remove();
      if (error) {
        const gap = out.textContent && !out.textContent.endsWith('\n') ? '\n' : '';
        out.classList.add('py-output-error');
        out.append(gap, el('span', { className: 'py-error', textContent: error }));
      }
      resolve();
    };
    const abort = (error) => {
      worker.terminate();
      worker.onmessage = worker.onerror = null;
      worker = undefined;
      finish(error);
    };

    worker ??= startWorker();
    worker.onerror = (e) => abort(`Python-Umgebung abgestürzt: ${e.message}`);
    worker.onmessage = ({ data }) => {
      if (data.started) {
        status.textContent = 'Berechne …';
      } else if ('text' in data) {
        status.remove();
        out.append(data.text);
      } else if (data.fatal) {
        console.error(data.fatal);
        abort('Pyodide konnte nicht geladen werden.');
      } else if (data.done) {
        finish(data.error && cleanError(data.error));
      }
    };
    onStart(() => abort('Gestoppt. Alle Variablen dieser Seite wurden zurückgesetzt.'));
    worker.postMessage(job);
  });

  function makeEditable(block, index) {
    block.setAttribute('contenteditable', 'plaintext-only');
    if (block.contentEditable !== 'plaintext-only') block.contentEditable = 'true';
    block.setAttribute('role', 'textbox');
    block.setAttribute('aria-multiline', 'true');
    block.setAttribute('aria-label', `Code ${index + 1}`);
    block.spellcheck = false;
    block.setAttribute('autocorrect', 'off');
    block.setAttribute('autocapitalize', 'off');
    block.addEventListener('blur', () => rehighlight(block));
  }

  // getJob liefert beim Start { code, template } aus den aktuellen Inhalten der Blöcke.
  function addRunner(block, index, getJob) {
    const pre = block.parentElement;
    let bar = pre.querySelector('.buttons');
    if (!bar) {
      bar = el('div', { className: 'buttons' });
      pre.prepend(bar);
    }

    const btn = el('button', { type: 'button', className: 'py-play-btn' });
    const showPlay = () => {
      btn.classList.remove('py-stop-btn');
      btn.innerHTML = document.getElementById('fa-play')?.innerHTML ?? '▶';
      btn.title = 'Ausführen (Strg+Enter)';
      btn.setAttribute('aria-label', `Code ${index + 1} ausführen`);
      btn.onclick = run;
    };
    const showStop = (stop) => {
      btn.classList.add('py-stop-btn');
      btn.textContent = '■';
      btn.title = 'Stoppen';
      btn.setAttribute('aria-label', `Code ${index + 1} stoppen`);
      btn.onclick = stop;
      btn.disabled = false;
    };
    bar.prepend(btn);

    const out = el('div', { className: 'py-output', hidden: true });
    out.setAttribute('role', 'status');
    pre.after(out);

    function run() {
      if (btn.onclick !== run || btn.disabled) return; // läuft oder wartet schon
      const job = { ...getJob(), files: templateFiles() };
      btn.disabled = true;
      out.hidden = false;
      out.classList.remove('py-output-error');
      out.textContent = 'Wartet auf Ausführung …';
      queue = queue
        .then(() => execute(job, out, showStop))
        .finally(() => { btn.disabled = false; showPlay(); });
    }
    showPlay();

    block.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); run(); }
    });
  }

  const templateFiles = () => {
    const files = {};
    for (const block of document.querySelectorAll('code.jinja')) {
      const name = [...block.classList].find((c) => c.endsWith('.html'));
      if (name) files[name] = codeOf(block);
    }
    return files;
  };

  const start = () => {
    let above;
    document.querySelectorAll('code:is(.jinja, .jinja-execute, .jinja-render, .py-execute)').forEach((block, index) => {
      makeEditable(block, index);
      if (block.matches('.jinja')) {
        above = block;
      } else if (block.matches('.jinja-execute')) {
        addRunner(block, index, () => ({ code: '', template: codeOf(block) }));
      } else if (block.matches('.jinja-render')) {
        const template = above;
        addRunner(block, index, () => ({ code: codeOf(block), template: codeOf(template) }));
      } else {
        addRunner(block, index, () => ({ code: codeOf(block) }));
      }
    });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();

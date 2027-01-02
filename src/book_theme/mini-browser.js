// Mini-Browser mit Adresszeile. Diese Datei und mini-browser.css sind in jinja_book, fastapi_book, http_book, javalin_book und jte_book identisch:
// in fastapi_book ändern, dann dort scripts/copy-shared.sh ausführen. Muss in book.toml nach code-editor.js und vor runner.js, http.js bzw. java-web-runner.js stehen.
// Es wird nichts über das Netzwerk geschickt: Die Antworten kommen von der Funktion answer, die createBrowser bekommt.
//   answer({ method, url, text }, onStart) liefert { status, reason, headers, text }, headers als Liste von [name, wert] mit kleingeschriebenen Namen.
//   undefined heißt: keine Antwort. Die Meldung eines geworfenen Fehlers erscheint anstelle der Antwort.
//   Mit onStart(stop) kann answer eine Funktion zum Abbrechen anbieten.
window.miniBrowser = (() => {
  const { el, codeOf, makeEditable, addPlayButton } = window.codeEditor;
  const REDIRECTS = [301, 302, 303, 307, 308];
  const MAX_REDIRECTS = 10;

  const parseUrl = (text, base) => {
    const url = new URL(base || /^[a-z]+:\/\//i.test(text) ? text : `http://${text}`, base);
    if (!/^https?:$/.test(url.protocol)) throw new TypeError('kein HTTP');
    // Beides meint den eigenen Rechner. fastapi dev zeigt 127.0.0.1 an.
    if (url.hostname === '127.0.0.1') url.hostname = 'localhost';
    // github.com und hypermedia.systems leiten auf https um. HTTP/2 verwenden Browser auch nur dort.
    if (url.hostname !== 'localhost') url.protocol = 'https:';
    url.hash = '';
    return url;
  };

  // Anfrage, die der Browser selbst erzeugt.
  const createRequest = (method, url, body) => {
    const version = url.hostname === 'localhost' ? 'HTTP/1.1' : 'HTTP/2';
    const text = [
      `${method} ${url.pathname}${url.search} ${version}`,
      `Host: ${url.host}`,
      'Accept: text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      ...(method === 'POST' ? ['Content-Type: application/x-www-form-urlencoded', '', body] : []),
    ].join('\n');
    return { method, url, version, text };
  };

  // Anfrage aus einem Codeblock.
  const parseRequest = (text) => {
    const [head, ...rest] = text.trim().split(/\n[^\S\n]*\n/);
    const [first, ...lines] = head.split('\n');
    const [method, path, version] = first.trim().split(/\s+/);
    if (!/^[A-Z]+$/.test(method) || !path?.startsWith('/') || !/^HTTP\/[\d.]+$/.test(version ?? '')) {
      throw new Error('Die erste Zeile muss aus Methode, Pfad und Version bestehen, z. B. GET /login HTTP/2.');
    }
    const wrong = lines.find((line) => !/^\s*[\w-]+:/.test(line));
    if (wrong !== undefined) {
      throw new Error(`„${wrong}“ ist kein Header. Header bestehen aus Name und Wert, z. B. Accept: text/html. Vor dem Request-Body steht eine Leerzeile.`);
    }
    const host = lines.map((line) => line.match(/^\s*host:\s*(\S+)/i)?.[1]).find(Boolean);
    if (!host) throw new Error('Es fehlt der Header Host, z. B. Host: github.com.');
    const body = rest.join('\n\n');
    return { method, version, url: parseUrl(host + path), text: `${head}\n\n${body}` };
  };

  const headerOf = ({ headers }, name) => headers.find(([key]) => key === name)?.[1];

  // Ab HTTP/2 steht hinter dem Statuscode kein Text mehr.
  const formatResponse = (version, { status, reason, headers, text }) => [
    `${version} ${status}${version.startsWith('HTTP/1') ? ` ${reason}` : ''}`,
    `date: ${new Date().toUTCString()}`,
    ...headers.map(([name, value]) => `${name}: ${value}`),
    '',
    text,
  ].join('\n');

  // Wie im echten Browser: 303 macht aus jeder Anfrage eine GET-Anfrage, 301 und 302 nur aus POST. Dann entfallen der Body und seine Header.
  // Alles andere bleibt bis auf Pfad und Host gleich.
  const redirect = ({ method, url: from, version, text }, response) => {
    const url = parseUrl(headerOf(response, 'location'), from);
    const toGet = response.status === 303 ? method !== 'HEAD' : [301, 302].includes(response.status) && method === 'POST';
    if (toGet) method = 'GET';
    const [head, ...body] = text.split('\n\n');
    const headers = head.split('\n').slice(1).filter((line) => !(toGet ? /^\s*(host:|content-)/i : /^\s*host:/i).test(line));
    const newHead = [`${method} ${url.pathname}${url.search} ${version}`, `Host: ${url.host}`, ...headers].join('\n');
    return { method, url, version, text: [newHead, ...(toGet ? [] : body)].join('\n\n') };
  };

  let count = 0;
  const createBrowser = (answer, startUrl = '') => {
    let current;
    let busy = false;
    let focusAfterLoad = false;
    const tab = el('div', { className: 'http-tab', textContent: 'Neuer Tab' });
    const address = el('input', { type: 'text', value: startUrl, spellcheck: false, autocapitalize: 'off', ariaLabel: 'Adresszeile' });
    address.setAttribute('autocorrect', 'off');
    const button = el('button', { type: 'submit', textContent: 'Öffnen' });
    const bar = el('form', { className: 'http-address' }, address, button);
    const frame = el('iframe', { title: `Inhalt des Browsers ${++count}` });
    // Ohne allow-scripts laufen keine Skripte aus dem HTML-Code. Links und Formulare fängt load ab.
    // shortcut: Bilder und CSS mit relativer Adresse kommen nicht von answer, erst nötig, wenn ein Kapitel sie braucht.
    frame.setAttribute('sandbox', 'allow-same-origin allow-forms');
    const createBox = (title, textContent) => el('section', { className: 'http-box' }, el('strong', { textContent: title }), el('pre', { className: 'http-text', textContent }));
    const messages = el('div', { className: 'http-messages', hidden: true });
    messages.setAttribute('role', 'status');
    const node = el('div', { className: 'http-window' }, tab, bar, frame, messages);

    const show = (url, html, focus) => {
      current = url;
      address.value = url.href;
      focusAfterLoad = focus;
      messages.hidden = true;
      frame.srcdoc = html;
    };

    const fail = (text) => {
      messages.hidden = false;
      messages.replaceChildren(createBox('HTTP-Antwort', text));
    };

    // Als type="button" löst Enter in der Adresszeile den Stopp nicht aus.
    const setStop = (stop) => {
      node.classList.toggle('http-stoppable', Boolean(stop));
      button.type = stop ? 'button' : 'submit';
      button.textContent = stop ? 'Stoppen' : 'Öffnen';
      button.onclick = stop ?? null;
    };

    const send = async (job) => {
      if (busy) return;
      busy = true;
      try {
        // Bei einer Weiterleitung erscheinen alle Anfragen und Antworten nacheinander.
        const boxes = [];
        let result;
        for (let i = 0; i <= MAX_REDIRECTS; i++) {
          if (i) job = redirect(job, result);
          result = await answer(job, setStop);
          if (!result) {
            messages.hidden = true;
            return;
          }
          boxes.push(createBox('HTTP-Anfrage', job.text), createBox('HTTP-Antwort', formatResponse(job.version, result)));
          if (!REDIRECTS.includes(result.status) || !headerOf(result, 'location')) break;
        }
        messages.replaceChildren(...boxes);
        const isHtml = headerOf(result, 'content-type')?.startsWith('text/html');
        show(job.url, isHtml ? result.text : el('pre', { textContent: result.text }).outerHTML, true);
        messages.hidden = false;
      } catch (e) {
        fail(e.message);
      } finally {
        busy = false;
        setStop();
      }
    };

    // Links und Formulare geben base an, damit relative Adressen funktionieren. Die Adresszeile nicht.
    const visit = (target, { base, method = 'GET', params } = {}) => {
      let url;
      try {
        url = parseUrl(target, base);
      } catch {
        fail(`„${target}“ ist keine HTTP-Adresse.`);
        return;
      }
      if (params && method === 'GET') url.search = params;
      send(createRequest(method, url, method === 'POST' ? String(params) : ''));
    };

    bar.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!busy) visit(address.value.trim());
    });

    frame.addEventListener('load', () => {
      const doc = frame.contentDocument;
      if (!doc) return;
      // Wie im echten Browser steht im Tab die Adresse, wenn die Seite keinen Titel hat.
      if (current) tab.textContent = tab.title = doc.title || current.href.replace(/^https?:\/\//, '');
      // Z. B. /docs besteht nur aus Skripten und bliebe sonst ohne Erklärung leer.
      if (doc.scripts.length && !doc.body.innerText.trim()) {
        doc.body.textContent = 'Diese Seite braucht JavaScript. Das läuft in diesem Browser nicht. Starte die App auf deinem Rechner, um sie zu sehen.';
      }
      doc.addEventListener('click', (e) => {
        const link = e.target.closest('a[href]');
        if (!link) return;
        e.preventDefault();
        const href = link.getAttribute('href');
        if (href.startsWith('#')) {
          const target = href === '#' ? doc.documentElement : doc.getElementById(href.slice(1));
          if (target) frame.contentWindow.scrollBy(0, target.getBoundingClientRect().top);
          return;
        }
        visit(href, { base: current });
      });
      doc.addEventListener('submit', (e) => {
        e.preventDefault();
        const form = e.target;
        const method = form.getAttribute('method')?.toUpperCase() === 'POST' ? 'POST' : 'GET';
        visit(form.getAttribute('action') || current.href, {
          base: current,
          method,
          params: new URLSearchParams(new FormData(form, e.submitter)),
        });
      });
      // Im Sandbox-iframe ignoriert der Browser autofocus. Beim Öffnen des Kapitels soll nichts springen.
      if (focusAfterLoad) doc.querySelector('[autofocus]')?.focus();
    });

    return { node, show, send, fail };
  };

  // Macht aus einem Codeblock eine editierbare Anfrage. Der Browser darunter zeigt nur die Antwort.
  const addRequest = (block, browser) => {
    browser.node.hidden = true;
    browser.node.classList.add('http-response-only');
    makeEditable(block, 'HTTP-Anfrage');
    block.parentElement.after(browser.node);
    addPlayButton(block, 'Anfrage abschicken', 'Anfrage abschicken', () => {
      browser.node.hidden = false;
      try {
        browser.send(parseRequest(codeOf(block)));
      } catch (e) {
        browser.fail(e.message);
      }
    });
  };

  // Macht aus einem Codeblock eine editierbare HTML-Seite, die der Browser unter der Adresse url anzeigt.
  const addPage = (block, browser, url) => {
    const pre = block.parentElement;
    let loaded;
    const load = (focus) => {
      loaded = codeOf(block);
      pre.classList.remove('code-changed');
      browser.show(parseUrl(url), loaded, focus);
    };
    makeEditable(block, 'HTML');
    block.addEventListener('input', () => {
      pre.classList.toggle('code-changed', codeOf(block) !== loaded);
    });
    addPlayButton(block, 'Seite im Browser laden', 'Seite im Browser laden', () => load(true));
    load(false);
  };

  return { createBrowser, addPage, addRequest };
})();

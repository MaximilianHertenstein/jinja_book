// Mini-Browser mit Adresszeile. Diese Datei und mini-browser.css sind in jinja_book, fastapi_book und http_book identisch:
// Änderungen immer in alle drei Bücher kopieren. Muss in book.toml nach code-editor.js und vor runner.js bzw. http.js stehen.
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
    return { method, url, version, body, text };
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
    return { method, version, url: parseUrl(host + path), body, text: `${head}\n\n${body}` };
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

  // Nach 307 und 308 wird die Anfrage unverändert wiederholt, sonst folgt eine GET-Anfrage.
  const redirect = ({ method, url, body }, response) => {
    const target = parseUrl(headerOf(response, 'location'), url);
    return [307, 308].includes(response.status) ? createRequest(method, target, body) : createRequest('GET', target, '');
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
    const request = el('pre', { className: 'http-text' });
    const response = el('pre', { className: 'http-text' });
    const requestBox = el('section', { className: 'http-box' }, el('strong', { textContent: 'HTTP-Anfrage' }), request);
    const responseBox = el('section', { className: 'http-box' }, el('strong', { textContent: 'HTTP-Antwort' }), response);
    const messages = el('div', { className: 'http-messages', hidden: true }, requestBox, responseBox);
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
      requestBox.hidden = true;
      response.textContent = text;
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
        let result = await answer(job, setStop);
        for (let i = 0; REDIRECTS.includes(result?.status) && headerOf(result, 'location') && i < MAX_REDIRECTS; i++) {
          job = redirect(job, result);
          result = await answer(job, setStop);
        }
        if (!result) {
          messages.hidden = true;
          return;
        }
        requestBox.hidden = false;
        request.textContent = job.text;
        response.textContent = formatResponse(job.version, result);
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

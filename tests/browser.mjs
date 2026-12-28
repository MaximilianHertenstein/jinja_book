// Prüft Templates, Python-Blöcke und das FastAPI-Kapitel: mdbook build && node tests/browser.mjs
import { testBook } from './firefox.mjs';

await testBook(async ({ open, inPage, until, setCode, clickButton, visit, messages, tab }) => {
  const TEMPLATE = 'code.jinja';
  const outputs = () => [...document.querySelectorAll('.py-output')].map((e) => e.textContent).join('\n');

  await open('templating_engines.html');
  await clickButton('code.jinja-render', 'Ausführen');
  await until(/<p> Hallo Alex <\/p>/, outputs);
  await setCode('code.jinja-render', 'username = "<b>Bo</b>"');
  await clickButton('code.jinja-render', 'Ausführen');
  await until(/Hallo &lt;b&gt;Bo&lt;\/b&gt;/, outputs);
  await setCode(TEMPLATE, '<p>\n{{ username </p>');
  await clickButton('code.jinja-render', 'Ausführen');
  await until(/TemplateSyntaxError in Zeile 2 des Templates/, outputs);

  // include liest das Template aus dem Block darüber.
  await open('templates_aufrufen.html');
  await clickButton('code.jinja-execute', 'Ausführen');
  await until(/Hallo Alice\. Wie geht es dir\?/, outputs);

  await open('templates_rendern.html');
  await inPage(() => document.querySelectorAll('.buttons [title^="Ausführen"]').forEach((button) => button.click()));
  await until(/(Hallo Alex\. Wie geht es dir\?[^]*){2}/, outputs);

  // Änderungen am Template gelten ab der nächsten Anfrage.
  await open('templates_mit_fastapi.html');
  await visit('http://localhost:8000/getGreeting?username=Alex');
  await until(/200 OK[^]*text\/html[^]*<p> Hallo Alex\. Wie geht es dir\? <\/p>/, messages);
  await until(/^localhost:8000\/getGreeting\?username=Alex$/, tab);
  await setCode(TEMPLATE, '<title>Gruß</title>Moin {{ username }}');
  await visit('http://localhost:8000/getGreeting?username=Ida');
  await until(/Moin Ida$/, messages);
  await until(/^Gruß$/, tab);
});

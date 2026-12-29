// Prüft Templates, Python-Blöcke und das FastAPI-Kapitel: mdbook build && node tests/browser.mjs
import { testBook } from './firefox.mjs';

await testBook(async ({ open, inPage, until, setCode, clickButton, visit, messages, tab }) => {
  const TEMPLATE = 'code.jinja-execute';
  const PYTHON = 'code.py-execute';
  const outputs = () => [...document.querySelectorAll('.py-output')].map((e) => e.textContent).join('\n');

  await open('templating_engines.html');
  const pythonLabel = () => getComputedStyle(document.querySelector('code.py-execute').parentElement, '::before').content;
  // Erst Python ausführen, dann das Template rendern.
  await clickButton(TEMPLATE, 'Rendern');
  await until(/UndefinedError in Zeile 1 des Templates: 'username' is undefined/, outputs);
  await clickButton(PYTHON, 'Ausführen');
  await clickButton(TEMPLATE, 'Rendern');
  await until(/<p> Hallo Alex <\/p>/, outputs);
  // Ein geänderter Wert gilt erst, wenn der Python-Block wieder ausgeführt wurde.
  await setCode(PYTHON, 'username = "<b>Bo</b>"');
  await until(/geändert, mit ▶ übernehmen/, pythonLabel);
  await setCode(TEMPLATE, '<p> Moin {{ username }} </p>');
  await clickButton(TEMPLATE, 'Rendern');
  await until(/<p> Moin Alex <\/p>/, outputs);
  await clickButton(PYTHON, 'Ausführen');
  await until(/^"Python"$/, pythonLabel);
  await clickButton(TEMPLATE, 'Rendern');
  await until(/Moin &lt;b&gt;Bo&lt;\/b&gt;/, outputs);
  await setCode(TEMPLATE, '<p>\n{{ username </p>');
  await clickButton(TEMPLATE, 'Rendern');
  await until(/TemplateSyntaxError in Zeile 2 des Templates/, outputs);

  // Ein if ohne else gibt nichts aus, wenn die Bedingung falsch ist.
  await open('boolesche_attribute.html');
  await clickButton(PYTHON, 'Ausführen');
  await clickButton(TEMPLATE, 'Rendern');
  await until(/<input type="checkbox" checked>/, outputs);
  await setCode(PYTHON, 'is_checked = False');
  await clickButton(PYTHON, 'Ausführen');
  await clickButton(TEMPLATE, 'Rendern');
  await until(/<input type="checkbox" >/, outputs);

  await open('kontrollstrukturen.html');
  await inPage(() => document.querySelectorAll('.buttons :is([title^="Ausführen"], [title^="Rendern"])').forEach((button) => button.click()));
  await until(/number 3\.[^]*Hallo Alex\.[^]*Hallo Ida\.[^]*Du bist noch nicht volljährig\./, outputs);

  // include liest das Template aus dem Block darüber.
  await open('templates_aufrufen.html');
  await clickButton(TEMPLATE, 'Rendern');
  await until(/Hallo Alice\. Wie geht es dir\?/, outputs);

  await open('templates_rendern.html');
  await inPage(() => document.querySelectorAll('.buttons [title^="Ausführen"]').forEach((button) => button.click()));
  await until(/(Hallo Alex\. Wie geht es dir\?[^]*){2}/, outputs);

  // Änderungen am Template gelten ab der nächsten Anfrage.
  await open('templates_mit_fastapi.html');
  await visit('http://localhost:8000/getGreeting?username=Alex');
  await until(/200 OK[^]*text\/html[^]*<p> Hallo Alex\. Wie geht es dir\? <\/p>/, messages);
  await until(/^localhost:8000\/getGreeting\?username=Alex$/, tab);
  await setCode('code.jinja', '<title>Gruß</title>Moin {{ username }}');
  await visit('http://localhost:8000/getGreeting?username=Ida');
  await until(/Moin Ida$/, messages);
  await until(/^Gruß$/, tab);
});

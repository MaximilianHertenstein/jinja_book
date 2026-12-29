# Templates und Templating-Engines

## Templates

Ein Template (Vorlage) ist ein Text mit Platzhaltern. Für die Platzhalter werden später Werte eingesetzt. Der Text um sie herum bleibt gleich.
So brauchen wir z. B. für die Begrüßung von 100 Benutzern nur ein Template und nicht 100 HTML-Dateien.

Wir schreiben hier HTML-Templates. Das sind HTML-Dateien, in denen zusätzlich Jinja-Code steht.

```html,jinja
<p> Hallo {{ username }} </p>
```

In diesem Template ist `{{ username }}` der Platzhalter.

## Templating-Engines

Eine Templating-Engine ist ein Programm, das aus einem Template und Werten eine Ausgabe erzeugt. Dieser Prozess wird *rendern* genannt.

Im Folgenden kannst du ein Template selbst rendern. Führe zuerst den Python-Code aus und rendere dann das Template.
Dafür erscheint der Button ▶, wenn du mit der Maus über einen Block fährst.

Zuerst legen wir in Python den Wert für den Platzhalter fest.

```python,py-execute
username = "Alex"
```

Danach rendern wir das Template von oben mit diesem Wert.

```html,jinja-execute
<p> Hallo {{ username }} </p>
```

Die Ausgabe ist normales HTML, das der Browser anzeigen kann.

Du kannst den Wert und das Template ändern. Die Ausgabe ändert sich dadurch nicht automatisch.
Nach einer Änderung am Wert musst du den Python-Code wieder ausführen und das Template neu rendern.

Wir werden im Unterricht die Templating-Engine Jinja (<https://jinja.palletsprojects.com/>) verwenden.

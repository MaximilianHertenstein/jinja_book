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

Eine Templating-Engine ist ein Programm, das aus einem Template und Werten eine Ausgabe erzeugt.

Z. B. wird aus dem Template von oben und dem Wert

```python,jinja-render
username = "Alex"
```

die Ausgabe

```html
<p> Hallo Alex </p>
```

erzeugt. Dieser Prozess wird *rendern* genannt. Die Ausgabe ist normales HTML, das der Browser anzeigen kann.

Du kannst das Template und den Wert ändern und das Template selbst rendern. Dafür erscheint der Button ▶, wenn du mit der Maus über den Python-Block fährst.

Wir werden im Unterricht die Templating-Engine Jinja (<https://jinja.palletsprojects.com/>) verwenden.

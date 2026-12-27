# Templating-Engines

Eine Templating-Engine ist ein Programm, das aus einer Vorlage (Template) und einem Wert eine Ausgabe erzeugt.

Z. B. wird aus dem Template

```html,jinja
<p> Hallo {{ username }} </p>
```

und dem Wert

```python,jinja-render
username = "Alex"
```

die Ausgabe

```html
<p> Hallo Alex </p>
```

erzeugt. Dieser Prozess wird *rendern* genannt.

Du kannst das Template und den Wert ändern und selbst rendern. Der Button ▶ dafür erscheint, wenn du mit der Maus über den Wert fährst.

Wir werden im Unterricht die Templating-Engine Jinja (<https://jinja.palletsprojects.com/>) verwenden.

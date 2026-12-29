# Boolesche Attribute

Die meisten Attribute in HTML benötigen einen Wert. Z. B. wird dem Attribut `href` immer ein Link zugewiesen.

```html
<a href = "https://www.ghse.de">GHSE</a>
```

Boolesche Attribute werden einfach nur angegeben

```html
<input type = "checkbox" checked>
```

oder ausgelassen.

```html
<input type = "checkbox">
```

In Jinja-Templates geben wir den Namen des Attributs mit einem `if`-Ausdruck aus. Die Bedingung hängt hier von einem Wert aus Python ab.

```python,py-execute
is_checked = True
```

```html,jinja-execute
<input type="checkbox" {{ "checked" if is_checked }}>
```

Wenn die Bedingung hinter `if` wahr ist, wird das Attribut angegeben. Ansonsten wird es ausgelassen.
Das siehst du, wenn du den Wert in `False` änderst, den Python-Code ausführst und das Template neu renderst.

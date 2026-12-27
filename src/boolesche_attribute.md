# Boolesche Attribute

Die meisten Attribute in HTML benötigen einen Wert. Z. B. wird dem Attribut `href` immer ein Link zugewiesen.

```html
<a href = "https://www.ghse.de">
```

Boolesche Attribute werden einfach nur angegeben

```html
<input type = "checkbox" checked>
```

oder ausgelassen.

```html
<input type = "checkbox">
```

In Jinja-Templates geben wir den Namen des Attributs mit einem `if`-Ausdruck aus.

```html,jinja-execute
<input type="checkbox" {{ "checked" if true }}>
```

Wenn die Bedingung hinter `if` den Wert `true` hat, wird das Attribut angegeben. Ansonsten wird es ausgelassen.

# Kontrollstrukturen

In Jinja-Templates können `for`-Schleifen und `if-else`-Statements ähnlich wie in Python genutzt werden.
Die Anweisungen stehen zwischen `{%` und `%}`. Eine Schleife endet mit `{% endfor %}`, ein `if-else`-Statement mit `{% endif %}`.
Im Folgenden sind Beispiele für die in Templates wichtigsten Kontrollstrukturen zu sehen.

## Zählerschleifen

`range(1, 4)` liefert wie in Python die Zahlen 1, 2 und 3.

```html,jinja-execute
{% for i in range(1, 4) %}
    <p>This is paragraph number {{ i }}.</p>
{% endfor %}
```

## Schleifen über Listen

```html,jinja-execute
{% for x in [1, 3] %}
    <p>Hello User {{ x }}.</p>
{% endfor %}
```

## if-else-Statements

```html,jinja-execute
{% if 2 * 2 == 5 %}
    <p>true</p>
{% else %}
    <p>not true</p>
{% endif %}
```

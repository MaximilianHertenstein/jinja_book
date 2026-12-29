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

Die Schleife erzeugt für jedes Element der Liste einen Absatz.

```python,py-execute
users = ["Alex", "Ida"]
```

```html,jinja-execute
{% for user in users %}
    <p>Hallo {{ user }}.</p>
{% endfor %}
```

## if-else-Statements

Welcher Absatz ausgegeben wird, hängt vom Alter ab.

```python,py-execute
age = 17
```

```html,jinja-execute
{% if age >= 18 %}
    <p>Du bist volljährig.</p>
{% else %}
    <p>Du bist noch nicht volljährig.</p>
{% endif %}
```

# Parameter und Ausdrücke

In dem Template können wir einen Parameter mit `{{ parametername }}` verwenden.
Anders als bei einer Python-Funktion werden die Parameter vorher nicht definiert.

Zwischen den geschweiften Klammern können wir Ausdrücke verwenden, die fast wie in Python aussehen.

Z. B.

```html,jinja
<p> Hallo {{ username + ". Wie geht es dir?" }} </p>
```

```python,jinja-render
username = "Alex"
```

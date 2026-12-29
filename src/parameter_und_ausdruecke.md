# Parameter und Ausdrücke

In einem Template können wir einen Parameter mit `{{ parametername }}` verwenden.
Anders als bei einer Python-Funktion müssen wir die Parameter vorher nicht definieren.

Zwischen den geschweiften Klammern können wir Ausdrücke verwenden, die fast wie in Python aussehen.

Z. B. können wir mit dem Wert

```python,py-execute
username = "Alex"
```

das folgende Template rendern.

```html,jinja-execute
<p> Hallo {{ username + ". Wie geht es dir?" }} </p>
```

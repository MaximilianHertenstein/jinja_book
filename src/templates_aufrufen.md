# Templates in anderen Templates aufrufen

Mit `{% include "dateiname" %}` können wir ein Template aus einem anderen Template heraus aufrufen.

Wir verwenden wieder das Template `greet_user.html`.

```html,jinja,greet_user.html
<p> Hallo {{ username + ". Wie geht es dir?" }} </p>
```

Den Wert für den Parameter legen wir mit `{% with parametername = wert %}` fest. Er gilt bis `{% endwith %}`.

```html,jinja-execute
<div>
    {% with username = "Alice" %}
        {% include "greet_user.html" %}
    {% endwith %}
</div>
```

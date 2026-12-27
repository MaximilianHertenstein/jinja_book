# Templates rendern

Um in einem Programm Templates zu rendern, müssen wir zunächst das Template in einer Datei speichern.
Dafür bietet es sich an, im Projektordner einen neuen Ordner mit dem Namen `templates` zu erstellen.
Dort speichern wir den Template-Code von oben

```html,jinja,greet_user.html
<p> Hallo {{ username + ". Wie geht es dir?" }} </p>
```

unter dem Namen `greet_user.html` ab. Auf dieser Seite ist die Datei schon für dich gespeichert.

Anschließend installieren wir die Bibliothek `jinja2`. Dafür müssen wir den folgenden Befehl im Terminal ausführen.

```
pip install jinja2==3.1.6
```

Alternativ können wir die folgende Zeile in `requirements.txt` ergänzen

```
jinja2==3.1.6
```

und die Bibliothek mit `pip install -r requirements.txt` installieren.

In der Python-Datei, in der wir Jinja nutzen wollen, müssen wir die folgenden Importe einfügen.

```python,py-execute
from jinja2 import Environment, FileSystemLoader
```

Dadurch werden die Klassen `Environment` und `FileSystemLoader` importiert.

Jetzt können wir mit dem folgenden Code ein `Environment` erzeugen. So heißt die Templating-Engine in Jinja.

```python,py-execute
loader = FileSystemLoader("templates")
environment = Environment(loader=loader, autoescape=True)
```

Dieses sucht im eben erstellten Ordner `templates` nach Dateien.
Weil wir `autoescape=True` verwendet haben, können wir mit diesem `Environment` HTML-Templates rendern.
Sonderzeichen in den Werten werden dabei umgewandelt, z. B. `<` in `&lt;`. Der Browser zeigt sie dann als Text an.

Wir können das `Environment` nun nutzen, um ein Template zu rendern und den Output in einem String zu speichern.
Dafür übergeben wir der Methode `get_template` den Namen des Templates und der Methode `render` einen Wert für den Parameter.

```python,py-execute
template = environment.get_template("greet_user.html")
output = template.render(username="Alex")
```

Den Output können wir anschließend ausgeben.

```python,py-execute
print(output)
```

Der gesamte Code ist noch einmal im folgenden Codeblock zu sehen.

```python,py-execute
from jinja2 import Environment, FileSystemLoader

loader = FileSystemLoader("templates")
environment = Environment(loader=loader, autoescape=True)
template = environment.get_template("greet_user.html")
output = template.render(username="Alex")
print(output)
```

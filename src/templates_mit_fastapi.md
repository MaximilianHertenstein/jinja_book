# Templates mit FastAPI rendern

Bisher haben wir den Output eines Templates mit `print` ausgegeben. Ein Server soll ihn stattdessen als Antwort auf eine HTTP-Anfrage an den Browser schicken.
Dafür verwenden wir das Framework `FastAPI`. Wie du damit eine App erstellst und Routen konfigurierst, steht im Buch [Server mit FastAPI](https://maximilianhertenstein.github.io/fastapi_book/).

Wir installieren FastAPI im Terminal mit dem folgenden Befehl.

```
pip install "fastapi[standard]==0.169.0"
```

Durch den Zusatz `[standard]` wird auch die Bibliothek `jinja2` installiert.

Das Template speichern wir wieder im Ordner `templates` unter dem Namen `greet_user.html` ab. Der Ordner liegt neben der Datei `main.py`.

```html,jinja,greet_user.html
<p> Hallo {{ username + ". Wie geht es dir?" }} </p>
```

In der Datei `main.py` erzeugen wir zusätzlich zur App ein Objekt der Klasse `Jinja2Templates`.
Es ersetzt den `FileSystemLoader` und das `Environment` aus dem Kapitel [Templates rendern](./templates_rendern.md).

```python,fastapi
from fastapi import FastAPI, Request
from fastapi.responses import HTMLResponse
from fastapi.templating import Jinja2Templates

app = FastAPI()
templates = Jinja2Templates(directory="templates")


@app.get("/getGreeting")
def greet_user(request: Request, username: str) -> HTMLResponse:
    values = {"username": username}
    return templates.TemplateResponse(request, "greet_user.html", values)
```

Die Methode `TemplateResponse` rendert das Template und erzeugt daraus die Antwort. Wir übergeben ihr drei Argumente:

- die Anfrage. Wir erhalten sie über den Parameter `request` mit dem Typ `Request`.
- den Namen des Templates.
- ein Dictionary mit den Werten für die Parameter des Templates. Der Schlüssel `"username"` ist der Name des Parameters im Template.

Den Wert für `username` lesen wir hier aus dem Query-Parameter der Anfrage aus.

Beim Aufruf von

<div class="http-browser" data-url="http://localhost:8000/getGreeting?username=Alex"></div>

wird `Hallo Alex. Wie geht es dir?` angezeigt.

`TemplateResponse` setzt den Content-Type-Header der Antwort auf `text/html`. Deshalb zeigt der Browser den Output als HTML-Seite an.
HTML-Sonderzeichen in den Werten werden bei Dateien mit der Endung `.html` auch ohne `autoescape=True` umgewandelt.

Du kannst in der Adresszeile einen anderen Namen eingeben oder das Template ändern. Änderungen am Template gelten ab der nächsten Anfrage.
Änderungen am Python-Code gelten erst, wenn du sie mit dem Button ▶ übernimmst.

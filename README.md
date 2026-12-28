# Jinja

Ein mdBook über die Templating-Engine [Jinja](https://jinja.palletsprojects.com/) mit Codeblöcken, die im Browser laufen (Pyodide 314.0.8).

**📖 Zum Buch:** https://maximilianhertenstein.github.io/jinja_book/

Zum Bauen genügt mdBook 0.5.4: `mdbook build` oder `mdbook serve`.

## Interaktive Blöcke

| Fence | Verhalten |
| --- | --- |
| `html,jinja` | editierbares Template ohne Button |
| `html,jinja,name.html` | wie oben, liegt zusätzlich als `templates/name.html` bereit |
| `html,jinja-execute` | Template, das ohne Werte gerendert wird |
| `python,jinja-render` | Werte, mit denen das Template darüber gerendert wird |
| `python,py-execute` | Python-Code |
| `python,fastapi` | vollständiges Programm mit einer FastAPI-App namens `app`, ▶ übernimmt Änderungen |
| `<div class="http-browser" data-url="http://localhost:8000/"></div>` | Mini-Browser für die App im Block darüber |

Alle `py-execute`-Blöcke einer Seite teilen sich ihre Variablen.

Die Dateien für Editor, Runner und Mini-Browser werden in `fastapi_book` geändert und mit `sh fastapi_book/scripts/copy-shared.sh` in die anderen Bücher kopiert.

## Test

`mdbook build && node tests/browser.mjs` prüft die interaktiven Blöcke in Firefox (Node ab Version 22). Auf GitHub läuft der Test bei jedem Push, getrennt von der Veröffentlichung.

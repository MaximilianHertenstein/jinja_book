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

Alle Python-Blöcke einer Seite teilen sich ihre Variablen.

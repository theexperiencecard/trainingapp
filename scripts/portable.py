"""Pack the production build as one offline HTML document in a desktop download."""
import re
import sys
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED

root = Path(__file__).resolve().parents[1]
dist = root / 'dist'
html = (dist / 'index.html').read_text()
script = re.search(r'<script type="module" crossorigin src="([^"]+)"></script>', html)
style = re.search(r'<link rel="stylesheet" crossorigin href="([^"]+)">', html)
if not script or not style:
    raise SystemExit('Build assets missing. Run npm run build and verify dist/index.html.')

js = (dist / script[1]).read_text().replace('</script', r'<\/script')
css = (dist / style[1]).read_text()
html = html.replace(script[0], '<script type="module">' + js + '</script>')
html = html.replace(style[0], '<style>' + css + '</style>')
pilot = '--pilot' in sys.argv[2:]
flags = 'data-portable data-pilot' if pilot else 'data-portable'
html = html.replace('<html lang="it">', f'<html lang="it" {flags}>')
html = re.sub(r'\s*<link rel="(?:manifest|apple-touch-icon)"[^>]+>', '', html)
html = html.replace('<div id="root"></div>', '<div id="root"><p>Estrai lo ZIP e apri index.html in Chrome, Edge, Firefox o Safari per compilare il questionario.</p></div>')

instructions = """TRAININGAPP — PROVA LOCALE
1. Estrai tutto lo ZIP in una cartella del computer.
2. Apri index.html con il tuo browser. Basta il file estratto, anche senza Internet.
3. Scegli la risposta e premi Continua. Indietro conserva la scelta.
   Alla fine premi Entra nella mia app.

Le risposte e gli appunti restano disponibili durante questa apertura.
Se il browser blocca i file locali, apri un terminale nella cartella estratta.
Con Python 3 esegui:
    python3 -m http.server 8765 --bind 127.0.0.1
Su Windows con Python puoi usare:
    py -m http.server 8765 --bind 127.0.0.1
Apri http://127.0.0.1:8765/ e lascia il terminale aperto durante la prova.
"""
if pilot:
    instructions = instructions.replace(
        "3. Scegli la risposta e premi Continua. Indietro conserva la scelta.\n   Alla fine premi Entra nella mia app.\n\nLe risposte e gli appunti restano disponibili durante questa apertura.",
        "3. Scegli un giorno e inserisci gli esercizi della tua scheda.\n"
        "   Durante la seduta puoi cambiare un esercizio e spuntare quanto fatto.\n"
        "4. Riapri lo stesso index.html con lo stesso browser per ritrovare la scheda.\n\n"
        "Il file .md e una copia di scheda e spunte. Scaricalo se il browser non salva.",
    )
with ZipFile(sys.argv[1], 'w', compression=ZIP_DEFLATED) as package:
    package.writestr('index.html', html)
    package.writestr('LEGGIMI.txt', instructions)
    package.write(root / 'src/assets/OFL-Barlow-Condensed.txt', 'OFL-Barlow-Condensed.txt')

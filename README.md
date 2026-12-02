# Training app

Repository di riferimento: https://github.com/theexperiencecard/trainingapp, ramo `main`.

Per riprendere il lavoro con una nuova IA: leggere [CONTEXTO.md](CONTEXTO.md) e
[AGENTS.md](AGENTS.md), poi solo i documenti indicati per il prossimo compito.

Al primo accesso si apre il questionario. Ogni risposta aggiorna le domande pertinenti. Dopo la conferma si entra nello spazio personale con disponibilità, settimana di esempio quando compatibile e appunti temporanei.

## Provarla in tre passi

1. Estrai lo ZIP della prova in una cartella e apri `index.html` in un browser del computer.
2. Scegli una risposta e premi **Continua**. Con **Indietro** puoi correggerla. Le domande a scelta multipla accettano più risposte.
3. Premi **Entra nella mia app**. Esplora la settimana, apri gli appunti o modifica le risposte. La chiusura o la ricarica della pagina azzera questa prova.

Se il browser aziendale blocca i file HTML locali, nella cartella estratta esegui `python3 -m http.server 8765 --bind 127.0.0.1` (Windows con Python: `py -m http.server 8765 --bind 127.0.0.1`) e apri `http://127.0.0.1:8765/`.

Per gli sviluppatori: con Node 24.22.1 e npm 11 eseguire `npm ci`, `npm run build` e `npm run preview`. Per generare il pacchetto della build eseguire `python3 scripts/portable.py /tmp/Trainingapp.zip`. I test storici di diario, timer e sedute dimostrative usano il percorso interno `/?view=lab`.

La direzione visiva riprende la palette e i titoli condensati di *Quota*. Il font [Barlow Condensed](https://github.com/google/fonts/tree/main/ofl/barlowcondensed) è incluso con la licenza OFL. La [fotografia alpina](https://images.unsplash.com/photo-1464822759023-fed622ff2c3b) è distribuita secondo la [licenza Unsplash](https://unsplash.com/license). Entrambe le risorse sono incluse nel file locale. Per la navigazione del modulo si è consultato il [modello delle pagine a domanda singola](https://github.com/alphagov/govuk-design-system/blob/main/src/patterns/question-pages/index.md).

## Prima prova personale

Per aprire direttamente la scheda manuale usa `?view=pilot` oppure genera lo ZIP con `python3 scripts/portable.py /tmp/Trainingapp-pilota.zip --pilot` dopo la build. Inserisci il programma che segui già. Gli esercizi e le spunte si salvano nel browser. Riapri la stessa pagina o lo stesso file con lo stesso browser. **Inizia una nuova settimana** toglie le spunte e conserva gli esercizi. Puoi scaricare una copia .md e recuperarla con **Apri una scheda salvata**. La voce **Questionario di allenamento** rimanda al percorso già disponibile.

## Stato dell’anteprima su GitHub Pages

Verifica del 2 dicembre 2026. [GitHub Pages](https://theexperiencecard.github.io/trainingapp/) serve il sorgente di `main` e la richiesta a `/src/main.tsx` restituisce 404. Per provare oggi l’app usa la build locale descritta sopra.
Per una futura pubblicazione autorizzata, con **Settings → Pages → Source** impostato su **GitHub Actions**, avvia **Actions → Publish app to GitHub Pages → Run workflow** sul ramo `main`. Il workflow verifica il codice e pubblica la cartella `dist`. Salva il collegamento dalla pagina dell’app in Safari per usare la schermata Home.

## Anteprima sul telefono da GitHub

1. Apri il repository con Safari o Chrome sul telefono e accedi con l’account che ha accesso. In GitHub scegli **Code → Codespaces → Create codespace on main**. Se riapri un Codespace già sul ramo `main`, esegui `git pull --ff-only` prima della build.
2. Nell’editor del Codespace apri il terminale e avvia l’anteprima. `nvm install` legge la versione da `.nvmrc`.

   ```bash
   nvm install
   npm ci
   npm run build
   __VITE_ADDITIONAL_SERVER_ALLOWED_HOSTS="${CODESPACE_NAME}-4173.app.github.dev" npm run preview
   ```

3. Nella scheda **Ports** apri l’indirizzo HTTPS della porta **4173** con **Open in Browser**. Mantieni la visibilità **Private** e usa lo stesso account GitHub. Dalla pagina dell’app puoi usare il menu del browser per aggiungerla alla schermata Home. Tieni il Codespace attivo durante la prova e arrestalo quando hai finito.

[Guida GitHub alle porte di Codespaces](https://docs.github.com/en/codespaces/developing-in-a-codespace/forwarding-ports-in-your-codespace)

## Controlli

- `npm run check`: esegue test, controllo dei tipi e lint, fermandosi al primo errore.
- `npm run build`: controlla i tipi e genera la versione compilata in `dist/`.
- `npm run preview`: serve localmente la build già generata, per verificarla.
- `npm test`, `npm run typecheck`, `npm run lint`: controlli singoli.

Vitest copre interfaccia e traduzioni, timer, inserimento dei numeri e volumi per giorno e attrezzo. Le prove interattive della versione compilata sono registrate nel piano.

Per verificare il flusso che riceve il fondatore, usa un solo giro di controlli e prova proprio il file estratto dallo ZIP.

```bash
npm run check && npm run build
python3 scripts/portable.py /tmp/Trainingapp.zip
unzip -o /tmp/Trainingapp.zip -d /tmp/trainingapp-verifica
CHROMIUM_PATH=/usr/bin/chromium node scripts/onboarding-e2e.cjs /tmp/trainingapp-verifica/index.html
```

Per ripetere la prova del diario con Playwright e Chromium già disponibili nel cloud, esegui `npm run build` e `CHROMIUM_PATH=/usr/bin/chromium node scripts/journal-e2e.cjs`. Lo script avvia un server locale e usa un profilo isolato.

Le versioni sono fissate in `package.json` e `package-lock.json`. TypeScript
6.0.3 è la versione stabile compatibile con l'intervallo dichiarato dal lint
(`typescript-eslint`: TypeScript <6.1); la versione 7 non è forzata.

## Prossime tappe

Diario, shell offline e timer sono provabili. Restano aperti la generazione delle schede, il percorso guidato completo, account, sincronizzazione e collaudo sui dispositivi.
I vincoli approvati e lo stato di ogni compito sono nel
[piano di lavoro](docs/05-piano-di-lavoro.md).
Il compito 2.1 richiede prove su un iPhone e un Android reali; la prova con le
persone richiede installazione sulla Home, account e sincronizzazione pronti.

Il workflow dei controlli automatici e la procedura per verificarlo sono in
[Controlli automatici](docs/06-controlli-automatici.md). Le indicazioni su modelli,
prossime tappe e ricerca sono in [Prossimi passi](docs/07-prossimi-passi-e-ricerca.md).

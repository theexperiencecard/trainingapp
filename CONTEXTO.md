# Ripresa rapida — aggiornato 2026-12-02

Riparti da `main`. Leggi AGENTS.md e il blocco «Diario integrato e distanza dal pilot» nel piano 05. Prima prova personale da consegnare: La mia scheda, ispirata a Quota. Scegli il giorno, aggiungi o cambia un esercizio, spunta il lavoro e ritrovalo alla riapertura nello stesso browser. Puoi iniziare una nuova settimana e scaricare il file Markdown di backup. ZIP autonomo con scripts/portable.py --pilot. Il primo accesso mostra una domanda per schermata. Avanti e indietro conservano le risposte. Dopo la conferma si apre lo spazio personale con settimana compatibile, guida e appunti temporanei. La settimana è visibile subito. Per F03/F04 la riga della panca apre il cambio su M1 per una singola giornata e il ripristino. La scelta resta dopo una modifica compatibile delle risposte e si azzera alla ricarica. Stima pilot 35/100 nel piano 05. Pacchetto locale da scripts/portable.py. Timer, diario e seduta guidata sono nel laboratorio ?view=lab. Criteri e copertura nel 22. La demo usa il profilo confermato e il catalogo sintetico condiviso. Alla conferma appare una settimana di esempio se compatibile, altrimenti i motivi. F03 apre una delle due sedute guidate, tre movimenti e sei serie salvate nel diario offline e cambio facoltativo panca → M1 sulla seconda serie. F04 guida otto serie su quattro movimenti, con cambio M1 e scelta temporanea di omettere l’ultima serie per tempo. In F03/F04 puoi cambiare entrambe le spinte di una singola giornata nell’anteprima e ripristinarle. Le serie salvate e i grafici restano distinti per attrezzo. F01/F02/F05 aprono entrambe le sedute miste del caso 28. L’anteprima del punto 2.2 mostra durata e serie per movimento e per seduta. Lo storico e il diario del cammino riportano alla seduta aperta. Il riepilogo parziale distingue le serie salvate da una seduta conclusa. Cinque serie in ingresso, dieci sui movimenti familiari. Ponte e dead bug hanno grafici giornalieri di ripetizioni, per lato nel dead bug, con il filtro settimanale del diario. Il cammino si conferma a parte. Il gesto o muscolo prioritario filtra settimane e demo. Questionario e catalogo dimostrativo usano il selettore src/core/planSelection.ts. Per le schede reali manca il catalogo revisionato. Casi di assegnazione nel 22 e revisione nel 29.
Mantieni questo riepilogo entro circa 60 righe; sostituisci lo stato superato.

## Direzione approvata
- Prima qualità scientifica per obiettivo/profilo; poi personalizzazione e sostituzioni.
- Ricerca estesa oltre forza/ipertrofia: generale, aerobico, mobilità, equilibrio e resistenza.
- Forza e ipertrofia richiedono scelte motivate. Valutare disponibilità 2–7 giorni,
  esperienza, capacità, recupero e vincoli; perimetro del documento 20 confermato.
- Target Pareto di circa 80% dei casi ordinari, da misurare nel pilot.
- Sostituzione manuale motivata. Il riepilogo confronta panca/chest press per forza e ipertrofia, con limiti di attrezzi e preferenze.
- Grafici per esercizio/variante; nessuna equivalenza automatica tra kg di attrezzi diversi.
- Sicurezza e integrità dei dati sono requisiti trasversali. Coach a pagamento dopo validazione.

## Stato verificato
- 0.1/0.2 completati: React/Vite, TypeScript rigoroso, Vitest, ESLint, un progetto npm.
- Node 24.22.1 (`.nvmrc`), npm 11; `npm ci`, `npm run check`, `npm run build`.
- Diario IndexedDB integrato con PR #1 Claude, storico filtrabile per settimana, volumi per giorno/attrezzo (incluse tre varianti del caso F03), preferenze temporanee, seduta sintetica con valori modificabili e richiamo dell’ultimo carico dello stesso attrezzo, sostituzione, timer e PWA IT/DE/EN. Avvio in README.
- 0.3 chiuso: GitHub Actions verificato verde/rosso/verde su ramo isolato; riferimenti nel 06.
- Repository condiviso: github.com/theexperiencecard/trainingapp, ramo `main`.
- Push autorizzato dall’utente; per riprendere verificare HEAD remoto e stato locale.
- Prova Chromium mobile eseguita. Collegamenti del flusso e selezioni con aree toccabili da 46 px e focus visibile. Pages serve il sorgente e mostra una pagina bianca (verifica 2 dicembre). L’utente ha scelto la sola prova locale. Prove Home su iPhone e Android ancora aperte.
- R0 completato: audit documentale, protocollo e requisiti. NON revisione scientifica conclusa.

## Prossimo: completare R2 — consigliato Codex con GPT-6.2 Astra, senza cambio automatico
- Rapporto esterno ricevuto e archiviato in `docs/ricerca/rapporto-esterno-2026-11-17.txt`.
- R1 chiusa come dossier mirato dopo assenso contestuale «Comunque continua»; non validazione clinica.
- Casi F01–F05 pronti nei documenti 26–28. Primo caso da risolvere nel 29: principiante a casa, senza attrezzi o cammino abituale, due sedute da 20 min. Con accesso a terra può simulare ponte e dead bug nelle due sedute e ritrovare il riscontro precedente per gesto. Senza pavimento il limite è esplicito. Scheda completa e familiarizzazione aerobica attendono il parere F01-Casa nel 29. Consegna al revisore nel 29; esiti e approvazioni ancora aperti. Schema locale 30 approvato per le serie di esempio. Cammino sintetico del 30 in IndexedDB v2. L’anteprima mista confronta i 20 minuti illustrativi con i tratti confermati della settimana scelta e i tempi per intensità. La registrazione avviene nel modulo condiviso. Account, database remoto e sync richiedono decisioni distinte. Si mantengono le cinque famiglie, con priorità ai casi frequenti nel lavoro di revisione (piano 05). Stima pilot e pesi nel 05.
- Q7: dossier `docs/18-screening-dolore-revisione.md`, pronto per revisione, non validato clinicamente.
- Registro: 29 articoli (12 testi/sezioni, 16 abstract, 1 metadati) + 7 documenti istituzionali valutati.
- S12 ACSM 2026 valutata; S13 Held solo abstract; S14 Russo solo metadati (editore 403).
- Bozze R2: dosi e casi candidati. Selettore tecnico implementato; contenuti reali e motore di prescrizione in attesa della revisione.
- Q1–Q15 rimappate alle definizioni ufficiali 08/10; l'addendum esterno aveva associazioni ipotetiche.
- Q6/Q8: dossier 19 con precedenze, sostituzioni e casi candidati; nessun algoritmo approvato.
- Perimetro F01–F05 adulti autonomi e gestione L01–L10 confermati; specialismi rinviati, non età/BMI.
- Completare revisione esercizi/istruzioni, revisione familiarizzazione aerobica proposta nel 21, taratura/incrementi/rientro/scarico.
- Poi revisione/approvazione R2 prima del motore; R3 ricerca utenti può procedere in parallelo.
- Modelli/consumo: 24; preferire risultato verificato per quota usata, senza inventare limiti account.

## Vincoli da conservare
- Prima della prova: installazione sulla Home per ogni partecipante; account e sync pronti.
- 2.1 si chiude solo con prove positive su iPhone E Android reali, app installata.
- Timer disponibile tra le serie delle sedute guidate e nel pannello generale. Il conto alla rovescia usa l’orario di fine persistito.
- Regole numeriche del prototipo non modificate. Cambi futuri: fonti, approvazione e test aggiornati.
- Nessuna nuova libreria, migrazione, account, segreto, pagamento o deploy implicito.
- Fine di ogni risposta: modello esatto per il prossimo compito; nessun cambio automatico.
- Ogni compito: breve consiglio Codex/altro strumento; se esterno, prompt mirato pronto.
- Prosegui fino ai vincoli reali del piano. Autorizzati subagenti sullo stesso modello per attività indipendenti; integra e verifica prima della consegna.
- Nei blocchi ampi salva ogni punto intermedio verificato e prosegui nello stesso turno: aggiorna questo file, fai commit e push su main e confronta gli SHA.

## Dove approfondire
- `docs/05-piano-di-lavoro.md`: stato e criteri; `DECISIONI.md`: storia delle scelte (righe recenti prevalgono).
- `docs/01-prodotto.md`: prodotto; `docs/00-architettura.md`: architettura approvata.
- `docs/06-controlli-automatici.md`: verifica CI; `docs/07-prossimi-passi-e-ricerca.md`: interviste.
- Pacchetto originale: allegato `pacchetto-codex.zip`, non versionato; contiene riferimenti personali.
  Audit autosufficiente in 08. Cataloghi, prototipo e specifiche storiche non sono ancora nel checkout.
  Prima di importarli, controllare e rimuovere dati personali; se l'allegato manca, richiederlo.
- Ambiente pubblicato dall’utente; nuovo runtime verificato. Nessuna ripubblicazione dell’agente.
- Controlla sempre `git status` e `git log`: nessuna esecuzione o pubblicazione è implicita nei documenti.

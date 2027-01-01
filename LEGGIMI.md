# Spese di casa

Versione 1.2.0

App per segnare le spese di casa su iPad e iPhone, con sincronizzazione in diretta e uso senza internet.

## File

- `index.html`: pagina e stile
- `app.js`: tutto il funzionamento (numero di versione in alto)
- `sw.js`: uso senza internet (stesso numero di versione)
- `manifest.webmanifest`, `icona-*.png`, `barlow*.woff2`: nome, icona, caratteri
- `regole-firebase.json`: regole da pubblicare nel database

Nei file non c'è nessuna spesa e nessun indirizzo di database: stanno solo sui dispositivi.

## Mettere online

1. Carica tutti i file nel repository, senza cartelle.
2. Settings, Pages, ramo `main`, cartella `/ (root)`.

## Sincronizzazione

1. Su console.firebase.google.com crea un progetto, poi Realtime Database.
2. In Regole sostituisci tutto con `regole-firebase.json` e pubblica. Vale per tutte e due le app, Spese di casa e Misura parametri.
3. Nell'app: Impostazioni, incolla l'indirizzo del database, Attiva.
4. Copia il link e aprilo (o incollalo in Impostazioni) sull'altro dispositivo.

Il codice si toglie da solo dall'indirizzo dopo l'apertura. Se l'app è già sulla schermata Home, incolla il link in Impostazioni.

Chi ha il link vede e modifica le spese: non va pubblicato.

I dati nel database sono cifrati (`Cif` in `app.js`): la chiave si ricava dal codice del link, che non arriva al database. Quelli in chiaro delle versioni fino alla 1.1.1 vengono presi, rimandati cifrati e poi tolti dal vecchio posto. Tutti i dispositivi devono avere la stessa versione.

## Regole di lavoro

- `regole-firebase.json` è lo stesso file in `spese` e `salute` e vale per tutte e due: tenerli uguali.
- La pagina carica solo i propri file e parla solo con Firebase (`Content-Security-Policy` in `index.html`).
- A ogni modifica alzare la versione in `app.js`, `sw.js` e qui.
- Non cambiare le chiavi `spese-di-casa-v1` e `spese-di-casa-collegamento`: contengono i dati.
- Mai mettere spese, link o codici nel repository.
- Le modifiche le carica Claude direttamente su GitHub, dopo il "vai".

# Spese di casa

Versione 1.1.0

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
2. In Regole incolla `regole-firebase.json` e pubblica.
3. Nell'app: Impostazioni, incolla l'indirizzo del database, Attiva.
4. Copia il link e aprilo (o incollalo in Impostazioni) sull'altro dispositivo.

Chi ha il link vede e modifica le spese: non va pubblicato.

## Regole di lavoro

- A ogni modifica alzare la versione in `app.js`, `sw.js` e qui.
- Non cambiare le chiavi `spese-di-casa-v1` e `spese-di-casa-collegamento`: contengono i dati.
- Mai mettere spese, link o codici nel repository.
- Le modifiche le carica Claude direttamente su GitHub, dopo il "vai".

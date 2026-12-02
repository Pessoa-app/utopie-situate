# Come pubblicare il sito su utopiesituate.collettivopessoa.it

Il sito è **statico**: basta copiare il **contenuto** della cartella `dist/` nella cartella del sottodominio.
Non servono database, PHP o altro.

## 0. Prima di caricare (solo se cambiate qualcosa)

Se avete modificato i testi in `content/pages.json` o il codice, rigenerate `dist/`:

```bash
npm run build
```

La build si ferma da sola se il testo di una pagina non coincide con `pages.json`.
Se il sottodominio sarà diverso da `utopiesituate.collettivopessoa.it`, indicatelo:

```bash
SITE_URL=https://indirizzo-scelto.collettivopessoa.it npm run build
```

(serve solo per i link di condivisione: anteprima social, sitemap).

## 1. Creare il sottodominio

Nel pannello dell'hosting (cPanel, Plesk, pannello Aruba / Register / SiteGround…):

1. **Domini → Sottodomini → Crea**: nome `utopiesituate`, dominio `pessoalunapark.it`.
2. Il pannello propone una cartella (per esempio `public_html/utopiesituate` oppure `utopiesituate.collettivopessoa.it/`). Annotatela.
3. Attivate il certificato **SSL / HTTPS** gratuito (Let's Encrypt) per il sottodominio, se il pannello non lo fa da solo.

## 2a. Caricare con il File Manager (il modo più semplice)

1. Comprimete il **contenuto** di `dist/` in un file zip (selezionate i file *dentro* `dist/`, non la cartella `dist` stessa).
   Su Mac: aprite `dist/`, selezionate tutto (⌘A), tasto destro → *Comprimi*.
   Attenzione: c'è un file nascosto, `.htaccess`. Per vederlo nel Finder premete ⌘⇧. (punto).
2. Nel File Manager entrate nella cartella del sottodominio, caricate lo zip ed estraetelo lì.
3. Controllate che `index.html` sia **direttamente** nella cartella del sottodominio (non in una sottocartella `dist/`).
4. Cancellate lo zip.

## 2b. Caricare via FTP (FileZilla o simili)

1. Host, utente e password FTP sono nel pannello dell'hosting (sezione *FTP*).
2. A destra aprite la cartella del sottodominio; a sinistra aprite `dist/`.
3. Selezionate **tutto il contenuto** di `dist/` e trascinatelo a destra.
   In FileZilla attivate *Server → Forza la visualizzazione dei file nascosti* per vedere e caricare `.htaccess`.
4. Aspettate la fine: sono circa 80 MB (25 MB sono il PDF), molte immagini piccole.

## 3. Controllare

- `https://utopiesituate.collettivopessoa.it/` → copertina del libro.
- `https://utopiesituate.collettivopessoa.it/#p-42` → apre la p. 42.
- `https://utopiesituate.collettivopessoa.it/capitolo-2021/` → porta al capitolo 2021 (pagina pensata per la condivisione e per i motori di ricerca).
- Il bottone **PDF** in alto a destra scarica `Utopie-Situate_Azzurra-M-Galeota_Pessoa-Luna-Park-2026_CC-BY-4.0.pdf`: il nome del file riporta titolo, autrice, editore, anno e licenza CC BY 4.0.
- Per l'anteprima social, incollate l'indirizzo in https://www.opengraph.xyz/ oppure nel debugger di Facebook.

## Aggiornamenti successivi

Rigenerate `dist/` e ricaricate tutto, sovrascrivendo. I file in `assets/` hanno un nome che cambia a ogni build:
potete cancellare quelli vecchi, ma lasciarli non fa danni.

## Cosa contiene `dist/`

| File / cartella | Cosa |
|---|---|
| `index.html` | tutto il libro (testo vero, leggibile anche senza JavaScript) |
| `assets/` | stile e codice dell'edizione interattiva |
| `img/` | immagini WebP in 4 misure (640–2400 px) |
| `fonts/` | Bodoni Moda e Archivo (in locale, nessuna chiamata a Google) |
| `Utopie-Situate_Azzurra-M-Galeota_Pessoa-Luna-Park-2026_CC-BY-4.0.pdf` | il PDF del libro |
| `og-copertina.jpg` | immagine di anteprima per i social |
| `apertura/`, `capitolo-2020/`, … | una pagina per capitolo, con titolo e descrizione |
| `sitemap.xml`, `robots.txt` | per i motori di ricerca |
| `.htaccess` | compressione e cache (server Apache; altrove viene ignorato) |

Il sito non usa cookie e non raccoglie dati: le cose che il lettore scrive o disegna (spazio di mezzo,
tabellone, baffi, appunti, scarabocchi) restano solo nel suo browser (localStorage).

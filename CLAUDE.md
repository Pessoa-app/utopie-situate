# Utopie Situate — edizione web interattiva

Questo kit serve a costruire un **sito statico** con l'edizione web della monografia
*Utopie Situate* (testi di Azzurra M. Galeota, Pessoa Luna Park, 2026).
Il sito andrà pubblicato su un **sottodominio** di pessoalunapark.it
(per esempio `utopiesituate.pessoalunapark.it`) caricando i file via FTP o File Manager dell'hosting.

## Regola principale: non stravolgere niente

- Testi, ordine delle sezioni, immagini e didascalie restano **identici** al libro.
  Non riscrivere, non riassumere, non correggere. Se trovi un refuso, segnalalo in `DA-VERIFICARE.md`.
- L'interattività aggiunge modi di leggere e di giocare, non nuovi contenuti.
- Le citazioni, le note e la bibliografia vanno riportate parola per parola.

## Cosa c'è nel kit

| Percorso | Contenuto |
|---|---|
| `content/pages.json` | Le 136 pagine del libro, in ordine. Per ognuna: `page` (numero stampato, `null` per copertina e quarta), `label`, `chapter`, `text` (testo pulito), `images` (src + alt), `html` (HTML già renderizzato della pagina, con stili inline). **È la fonte principale.** |
| `content/chapters.json` | I 19 blocchi del libro (copertina, Apertura, Due parole, Intermezzo, capitoli I–V, Digressione, Gioco, Epilogo, apparati, crediti, quarta) con gli indici delle pagine. |
| `content/testo-completo.md` | Tutto il testo in lettura continua, diviso per capitolo, con commenti `<!-- pagina · label -->`. Utile per controllare. |
| `content/testo-google-doc-codici-T.txt` | Il testo del Google Doc di correzione, con i codici `[T0001]…`. Serve solo come riferimento: in caso di dubbio vale `pages.json`. |
| `assets/` | Tutte le immagini usate nel libro (originali ad alta risoluzione) + `pessoa-logo.svg`, `goodea-logo.png`, `goodea-logo-white.png`. |
| `source/Utopie Situate — riordinata.dc.html` | Il sorgente originale dell'impaginato (formato Claude Design). Contiene anche i dati dei giochi (tabellone, baffi, puntini, cronologia, glossario, note) dentro la funzione `renderVals()`. |
| `pdf/utopie-situate-web.pdf` | Il PDF del libro (immagini compresse) da offrire con il bottone «Scarica il PDF». |

Tutte le immagini usate nel libro sono in `assets/`.

## Identità visiva (dal libro)

- Font: **Bodoni Moda** (titoli e testo) e **Archivo** 600/700 (etichette maiuscole spaziate). Da Google Fonts o self-hosted.
- Colori: giallo `#FFDD00`, azzurro `#00A7E1`, rosso `#CC2220`, arancio `#FF6D2D`, verde `#2BD9A1`, nero `#000000`, bianco.
- Filetti neri da 1,5 px sotto le testatine; etichette in Archivo maiuscolo 9px con letter-spacing 0.09em.
- Segni del libro: ● riquadro interattivo, ▣ didascalia, § stacco, gioco = "pagina da usare con le mani".

## Funzioni richieste

1. **Due modalità di lettura**
   - *Leggi*: scorrimento verticale responsive (prima il telefono), testo a colonna leggibile, immagini a tutta larghezza.
   - *Sfoglia*: le pagine del libro come sono (usa l'`html` di `pages.json` scalato in un contenitore 175×245 mm, oppure immagini delle pagine), con effetto pagina che gira e doppie pagine affiancate su schermi larghi.
2. **Indice** sempre accessibile, barra di avanzamento, link profondi per capitolo (`#capitolo-2021`).
3. **Note**: clic sul numero in apice → la nota si apre accanto o sotto al paragrafo (testo da `notesAll`).
4. **Glossario**: i termini (spazio di mezzo, warm data, gioco critico, transitorio-strutturato, ecc.) mostrano la definizione al passaggio/tap.
5. **Immagini**: lightbox a schermo intero con didascalia; le doppie pagine diventano immagini larghe scorrevoli.
6. **Giochi giocabili** (dati in `renderVals()` del sorgente):
   - tabellone della jam con dado virtuale e segnalini (2–4 giocatori, 30 caselle, regole del libro);
   - «Unite i puntini»: 24 punti della sagoma dell'edicola, si unisce col dito/mouse;
   - «Mettete i baffi su dieci cose» e i baffi da trascinare;
   - scarabocchio e «Che cosa avete lasciato andare oggi» come fogli da disegno/scrittura.
7. **Riquadri interattivi**: lo spazio di mezzo scelto dal lettore nell'Apertura viene salvato (localStorage) e ripreso nel tabellone e nell'Epilogo, come promette il testo.
8. **Cronologia e roadmap** come linee del tempo; i numeri di «Ora diamo i numeri» si animano all'ingresso.
9. Bottone **Scarica il PDF** e licenza **CC BY 4.0** ben visibile.

## Vincoli tecnici

- Sito **statico** (HTML/CSS/JS, oppure Astro/Vite con build statica): nessun database, nessun backend.
- Leggero: immagini convertite in WebP/AVIF con `srcset` (max ~2400 px), lazy loading.
- Accessibile: testo vero (non immagini di testo), alt, navigazione da tastiera, contrasto.
- SEO base: un titolo e una descrizione per capitolo, Open Graph con la copertina.
- Output finale in `dist/`, pronto da caricare nella cartella del sottodominio.

## Obblighi da rispettare

- Crediti e loghi come nel colophon: **Regione Campania** (contributo L.R. 19/2019, Direzione Generale Governo del Territorio), **Pessoa Luna Park**, **Goodea S.r.l. — partner tecnico**.
- Licenza: © 2026 Pessoa Luna Park APS, CC BY 4.0, con link a https://creativecommons.org/licenses/by/4.0/legalcode.it
- Le note di impaginazione presenti nel sorgente (blocchi `showLayoutNotes`) **non** vanno mostrate.

## Come procedere

1. Leggi `content/chapters.json` e `content/pages.json`, poi proponi struttura del sito e componenti prima di scrivere codice.
2. Costruisci prima l'Apertura completa con una modalità di lettura e un gioco, e fammela vedere in locale.
3. Poi completa tutti i capitoli, verifica che nessun testo sia stato alterato (confronta con `testo-completo.md`) e prepara `dist/`.

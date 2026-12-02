# Utopie Situate — proposta tecnica per l'edizione web immersiva

## 1. Stack

**Vite + JavaScript vanilla**, nessun framework. Tre dipendenze:

| Pacchetto | A cosa serve |
|---|---|
| `vite` (sviluppo) | server locale e build statica in `dist/` (file con hash, CSS e JS minificati) |
| `sharp` (sviluppo) | converte le immagini di `assets/` in WebP a 640/1280/1920/2400 px per `srcset` |
| `node-html-parser` (sviluppo) | legge l'`html` di `pages.json` e lo prepara senza toccarne il testo |
| `@fontsource-variable/bodoni-moda`, `@fontsource/archivo` | font self-hosted (niente chiamate a Google: meglio per privacy/GDPR) |

**Niente librerie per la pagina che gira né per i giochi.** La pagina che gira è fatta con trasformazioni CSS 3D (`rotateY` + `backface-visibility`), i giochi con SVG e Pointer Events (mouse, dito e penna con lo stesso codice). Così il JS resta sotto i ~30 KB e non dipendiamo da librerie abbandonate (come turn.js, che richiede jQuery).

## 2. Struttura dei file

```
content/, assets/, pdf/, source/      ← il kit, mai modificato
scripts/
  prepare-content.mjs   pages.json → HTML delle pagine + dati (note, glossario, capitoli) + immagini WebP
  verify-text.mjs       confronta il testo di ogni pagina pubblicata con pages.json
src/
  main.js               avvio, router (#p-42, #apertura…)
  book.js               impaginazione, modalità, pagina che gira, navigazione
  ui.js                 indice, barra di avanzamento, foglietti (note, glossario), lightbox
  games/dots.js         «Unite i puntini»  (poi: tabellone, baffi, scarabocchio, foglio)
  styles/*.css
index.html              le pagine vengono inserite qui già al build (testo vero, leggibile anche senza JS)
dist/                   output da caricare via FTP
```

## 3. Come rendo le pagine a partire da `pages.json`

Lo script `prepare-content.mjs`, a ogni avvio/build:

1. prende l'`html` di ogni pagina **così com'è** (stili inline compresi), toglie solo gli attributi tecnici `data-dc-tpl`;
2. sostituisce `src="assets/…jpg"` con WebP + `srcset` + `loading="lazy"`;
3. aggiunge solo **attributi e involucri**, mai testo: i numeri in apice diventano link alle note, i termini del glossario vengono avvolti in uno `<span>` che apre la definizione, le righe dell'Indice e i rimandi «p. 85» diventano link;
4. trasforma ogni `font-size: 12px` inline in una variabile CSS (`--n:12px`), così la stessa pagina può essere stampata in scala 1:1 oppure «riflowata» con corpi più grandi;
5. **controlla il testo**: il testo di ogni pagina dopo la preparazione deve essere identico carattere per carattere a quello dell'`html` originale, e coincidere con il campo `text` di `pages.json`. Se una sola lettera cambia, il build si ferma.

Le note e il glossario vengono letti dalle pagine Note (p. 132) e Glossario (pp. 129–130) di `pages.json`, non riscritti.

## 4. Desktop, tablet, telefono

La pagina vive sempre a 175 × 245 mm (661 × 926 px CSS) e viene scalata con `transform: scale()`, quindi proporzioni e impaginazione restano esatte. Il colore di fondo della pagina riempie tutto lo schermo.

| Schermo | Modalità | Come si avanza |
|---|---|---|
| largo (doppia pagina leggibile, testo ≥ ~70% della stampa) | **Doppia**: libro aperto, ogni metà schermo prende il colore della sua pagina | la pagina destra gira sul dorso (3D) |
| medio / tablet in verticale | **Pagina singola** a tutto schermo | la pagina si stacca dal bordo sinistro e gira |
| telefono, o quando il testo diventerebbe troppo piccolo | **Riflowata**: una pagina alla volta in verticale, ciascuna alta almeno uno schermo, con colore, gerarchia, filetti e immagini; le doppie fotografiche diventano immagini larghe scorrevoli | scroll con aggancio morbido (snap) |

La scelta è automatica (e si aggiorna se ruoti il telefono o ridimensioni la finestra); dall'indice si può forzare «Pagina» o «Testo».

Navigazione: frecce, PagSu/PagGiù, spazio, rotellina, swipe; `Home`/`Fine`; `I` apre l'indice; `Esc` chiude. Le pagine non visibili sono `inert`, quindi il tab non finisce su link nascosti.

## 5. Interattività

- **Foglietti**: note e glossario si aprono come un foglietto di carta sopra la pagina, vicino alla parola (su telefono dal basso); chiusura con `Esc`, clic fuori o tasto.
- **Riquadro dell'Apertura** (p. 5): accanto a «● Riquadro interattivo» compare «✎ scrivi»; lo spazio di mezzo scritto viene salvato in `localStorage` e verrà ripreso dal tabellone e dall'Epilogo.
- **Lightbox** a schermo intero sulle foto, con didascalia.
- **Movimento con misura**: titoli e immagini entrano con dissolvenza breve quando la pagina diventa visibile; leggero parallasse sulle foto al vivo. Con `prefers-reduced-motion` tutto diventa un semplice cambio di pagina.
- **Interfaccia che si ritira**: segno «Indice» in alto a sinistra, numero di pagina e «PDF» in alto a destra, filo di avanzamento in basso. Compaiono quando muovi il mouse o tocchi, spariscono dopo 2,5 s. Il colore dell'interfaccia segue l'inchiostro della pagina sotto (nero sul giallo, bianco sul nero).

## 6. Deep link

`#p-42` per ogni pagina numerata, `#copertina`, `#quarta`, e per i capitoli: `#apertura`, `#due-parole`, `#intermezzo`, `#capitolo-2020`, `#capitolo-2021`, `#digressione`, `#capitolo-2022`, `#capitolo-2026`, `#metodo`, `#gioco`, `#epilogo`, `#cronologia`, `#glossario`, `#indice-tematico`, `#note`, `#bibliografia`, `#crediti`.

## 7. Cosa contiene il prototipo

Copertina, occhietto, colophon e indice (pp. 0–3, inclusi perché stanno fra copertina e Apertura e contengono crediti e licenza obbligatori), Apertura completa (pp. 4–8, compresa la doppia con il neon) e «Unite i puntini» (p. 84).

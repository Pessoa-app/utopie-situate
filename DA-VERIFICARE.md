# Da verificare

Possibili refusi o incoerenze trovati durante la costruzione del sito.
**Nessuno è stato corretto**: il sito riporta il testo esattamente come in `content/pages.json`.
Se decidete di correggerli, va fatto nella fonte (`pages.json`) e il sito si rigenera.

## Copertina e Apertura

| Pagina | Dove | Cosa | Nota |
|---|---|---|---|
| p. 5 | 2º paragrafo | «Se **l'**idea di un soggetto generale…» | apostrofo dritto `'`; altrove nel libro è tipografico `’` |
| p. 5 | 3º paragrafo | «un **po'** sospesi» | apostrofo dritto |
| p. 5 | 4º paragrafo | «**un'**ex-qualcosa» | apostrofo dritto |
| p. 5 | 5º paragrafo | «della modernità&nbsp;&nbsp;**"**il segno di un vuoto… nel passato**"**.⁴» | doppio spazio (uno è non separabile) prima della citazione; virgolette dritte `" "` mentre il resto del libro usa le caporali « » |
| p. 8 | ultimo paragrafo della 1ª colonna | «non ne ha **l'**ambizione» | apostrofo dritto |
| copertina / p. 2 / p. 4 | nome dell'autrice | «Azzurra **M.** Galeota» in copertina, «Azzurra Galeota» nel colophon e nell'occhiello dell'Apertura | forse voluto; da confermare |
| p. 4 | sommario in corsivo | l'HTML del sorgente fissa l'altezza del paragrafo a 323 px | non è un refuso: nella versione riflowata l'altezza viene lasciata libera |

## Resto del libro

Controllo automatico su tutte le 136 pagine (apostrofi e virgolette dritte, doppi spazi, spazi prima della punteggiatura, parole ripetute, punti doppi). Oltre a quelli sopra:

| Pagina | Dove | Cosa | Nota |
|---|---|---|---|
| p. 16 | testo sotto «Chi c’era» | «nel pieno **dell'**estate» | apostrofo dritto |
| p. 25 | didascalia P08 | «PRIMA **DELL’**APERTURA **ALL'**EX OSPEDALE MILITARE» | nella stessa riga un apostrofo tipografico e uno dritto |
| p. 29 | manifesto | «il diritto **all'**incoerenza» | apostrofo dritto |
| p. 62 | gioco «Aprite una mappa» | «PLP **all'**Ex Ospedale Militare» | apostrofo dritto |
| quarta di copertina | testo | «**dell'**onirico», «**un'**idea rinnovata», «**un'**idea di edicola», «ha **l'**ambizione» | apostrofi dritti; nella stessa pagina ci sono anche apostrofi tipografici («nell’anno», «l’accessibilità») |

Segnalati dal controllo ma **non** refusi: le testatine ripetute («INDICE / indice», «PRIMA / PRIMA», «CRONOLOGIA / cronologia»…), «passo passo» (p. 110), il doppio spazio dopo ✕ e ○ a p. 82 (è impaginazione).

## Note tecniche (non testuali)

- Il rimando di p. 84 «il capitolo quarto (p. 85)» è cliccabile e porta alla p. 85.
- Il rimando «→ p. 130» della nota a margine di p. 5 porta al Glossario B: corretto.

## Ordine delle pagine: scostamento voluto

Su richiesta dell'autrice, nell'edizione web «Dopo» (Angri) segue subito «Prima»: le due pagine sono affiancate nella doppia pagina 14–15.

| Pagina | Libro (prima) | Web e PDF |
|---|---|---|
| Prima | p. 14 | p. 14 |
| Dopo | p. 18 | p. 15 |
| Tavola — cantiere 2019 | p. 15 | p. 16 |
| I volti del cantiere | p. 16 | p. 17 |
| Il turno della sera | p. 17 | p. 18 |

Cambia solo il numero di pagina nel piede; i testi sono identici. Nessun rimando interno punta a queste pagine.
**PDF scaricabile:** riordinato come il sito (3 dicembre 2026): «Dopo» è ora la p. 15 e le pagine del cantiere sono 16–18; i quattro numeri di pagina nel piede sono stati riscritti con lo stesso carattere. Il PDF con l'ordine originale resta nella cronologia git (commit 4a0f53b). **Da decidere per la stampa:** se lo spostamento vale anche per il libro stampato.
Lo scostamento è dichiarato in `scripts/order.mjs`.

# Utopie Situate — edizione web

Prototipo: copertina, occhietto, colophon, indice, Apertura (pp. 4–8, compresa la doppia con il neon) e «Unite i puntini» (p. 84).

## Vederlo in locale

Serve Node.js (già installato su questo Mac). Dalla cartella del kit:

```bash
npm install
```

```bash
npm run dev
```

Poi aprite http://localhost:5173 nel browser. Dal telefono, sulla stessa rete Wi‑Fi, usate l'indirizzo «Network» che compare nel terminale (per esempio `http://192.168.1.66:5173`).

## Comandi

| Comando | Cosa fa |
|---|---|
| `npm run dev` | prepara i contenuti e avvia il server locale |
| `npm run build` | prepara i contenuti, crea `dist/` e verifica il testo di ogni pagina contro `pages.json` |
| `npm run verify` | solo la verifica del testo |

## Comandi di lettura

Frecce / spazio / rotellina / swipe per girare pagina · `I` apre l'indice · `Esc` chiude · deep link `#p-42`, `#apertura`, `#copertina`.
Dall'indice si può scegliere la vista: Automatica, Pagina (libro) o Testo (riflowata).

## Pubblicare

Le istruzioni per caricare `dist/` sul sottodominio (File Manager o FTP) sono in [CARICAMENTO.md](CARICAMENTO.md).
I possibili refusi trovati (non corretti) sono in [DA-VERIFICARE.md](DA-VERIFICARE.md).

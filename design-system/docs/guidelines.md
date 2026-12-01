# BikeOne Design Guidelines

Stand: design-system 1.3.0 (2026-12-01). Gilt für die Website (`website/`), den Shop (`backend/apps/storefront/`, seit Stage 2 angebunden) und jedes weitere Projekt.
Die Werte stehen in `tokens/tokens.json` (Quelle) und `dist/` (erzeugt); die Spezimen-Seite `dist/index.html` zeigt alles gerendert, `dist/tokens.md` ist die vollständige Token- und Kontrasttabelle.
Dieses Dokument erklärt, wann man was benutzt. Es wiederholt keine Werte, die der Generator schon ausgibt, außer dort, wo die Regel an der Zahl hängt.

**Status der Aussagen:** "Entscheidung" = vom Inhaber entschieden oder im Code erzwungen (Check). "Beobachtet" = so ist es heute im Code, nicht eigens entschieden.
"Vorgeschlagen" = Vorschlag, nirgends erzwungen, wartet auf Inhaber oder Designer. Alles Vorgeschlagene ist in der Spalte oder am Satzanfang so markiert.

## 1. Prinzipien (aus `website/docs/redesign.md`)

1. **Schnell.** Statisches HTML, CSS unter 30 KB und JS unter 10 KB je Seite, eigene Schriften nur als German-only-Subset (zusammen 38 KB auf der Startseite). Jede neue Schrift, jedes Bild und jedes Script muss in dieses Budget passen (Check `size`).
2. **Barrierefrei, gemessen statt behauptet.** Kontraste werden aus den Tokens berechnet und in jedem Gate geprüft (Abschnitt 3 und 12). Eine Farbe ohne Paar in `pairs.json` gilt als ungeprüft.
3. **Ehrlich.** Keine erfundenen Aussagen, Preise, Bewertungen oder Ersparnisse; nichts, was nicht belegt ist (offene Behauptungen: `website/docs/TODO.md`).
4. **Ruhig und direkt.** Eine Hauptaktion pro Seite ("Termin buchen"), kurze Sätze, wenig Farbe: Rot ist Signal, nicht Dekoration.
5. **Keine Dritten beim Rendern.** Keine Schrift-CDN, kein Tracker, kein Embed ohne Klick (Abschnitt 6, Consent-Box).

## 2. Schriften (Entscheidung des Inhabers, 2026-11-30; Details `website/docs/fonts.md`)

| Rolle | Token | Schrift | Gewichte im Einsatz | Wo |
| --- | --- | --- | --- | --- |
| Display | `--font-display` | Space Grotesk | 700 in Website und Shop (Entscheidung des Inhabers, 2026-11-30: Überschriften möglichst gleich). 600 liegt im Paket und wird nicht für Überschriften benutzt; 500 wird nicht ausgeliefert und nie verlangt | h1 bis h4, Eyebrow, Navigation, Markenliste, Spaltentitel, Produkttitel |
| Fließtext | `--font-body` | Inter | 400 (Text), 700 (Buttons, `<strong>`, Öffnungszeiten-Labels). 600 nur, wo eine Abstufung zwischen 400 und 700 nötig ist (Shop: Navigation, Preise) | Absätze, Buttons, Formulare |
| Mono | `--font-mono` | keine geladene Schrift, nur der Systemstack | nicht benutzt | Platz ist reserviert |
| Ziffern | `--font-numeric` | `tabular-nums` | | Preise, Uhrzeiten, Öffnungszeiten, Tabellen |

- 500 (in der Vorgabe des Inhabers genannt) wird nirgends gebraucht und deshalb nicht ausgeliefert. Neues Gewicht = erst benutzen, dann ausliefern, Minor-Version (Abschnitt 13).
- Beide Schriften sind selbst gehostet (woff2, SIL OFL 1.1, Lizenztexte neben den Dateien), mit `unicode-range` auf den deutschen Zeichensatz beschnitten. Ein Zeichen außerhalb des Satzes fällt auf Arial zurück (heute `Ư` und `₂`). Wer andere Zeichen zeigt (Kunden- und Produktnamen im Shop), lädt `latin` oder `latin-ext` selbst nach oder erweitert `GERMAN` in `scripts/specimen.mjs`.
- Die Stacks nennen eine metrikgleiche Fallback-Schrift (`Space Grotesk Fallback`, `Inter Fallback`), damit der Schriftwechsel keine Zeile verschiebt. Genau eine Datei wird vorgeladen (Space Grotesk 700).
- Zahlen, die untereinander stehen müssen: `font-variant-numeric: var(--font-numeric);` (Rezept, bei Öffnungszeiten im Einsatz; Preise im Shop gleich). Beide Schriften haben `tnum`.
- Eine Mono-Schrift nachrüsten (nur auf Wunsch des Inhabers; für Codes und Bestellnummern, nicht für Preise): fünf Schritte in `design-system/README.md`, Abschnitt "Mono slot and tabular numerals" (Paket installieren, in `FONTS` eintragen, `npm run fonts`, `font.mono` ersetzen, Minor-Version). Der Systemstack bleibt der Fallback.

**Typo-Rollen** (beobachtet; Stage 1b fasst die elf Stufen `--text-1` bis `--text-11` zu etwa sieben zusammen, dabei können sich Namen ändern, das wäre eine Major-Version):

| Rolle | Token, Schrift | Weitere Regeln |
| --- | --- | --- |
| h1 | `--text-h1`, Display 700 | Zeilenhöhe 1.15, `text-wrap: balance`, Silbentrennung an (`hyphens: auto`) |
| h2 | `--text-h2`, Display 700 | wie h1 |
| h3 | `--text-9`, Display 700 | |
| Kartentitel | `--text-8`, Display 700 | |
| Lead | `--text-7`, Inter, `--ink-muted` | Zeilenbreite 39em |
| Fließtext | `--text-base`, Inter 400, Zeilenhöhe 1.6 | |
| Datum, Spaltentitel, Nebentext | `--text-2` | Spaltentitel: Display 700, Großbuchstaben, 0.14em Laufweite |
| Eyebrow | `--text-1`, Display 700, Großbuchstaben | 0.14em Laufweite, `--accent-strong` |

Regel: Zeilenbreite nie in `ch` (folgt der Schrift und verschiebt beim Schriftwechsel), sondern in `em` oder `rem` (Check `design`).

## 3. Farbe

Alle Werte kommen als `var(--name)`; ein Farbliteral (`#hex`, `rgb(`) im App-CSS lässt den Check `design` scheitern. Hell und Dunkel stehen in `dist/tokens.css` und `dist/tokens-dark.css`.

**Dunkles Schema:** definiert und kontrastgeprüft. **Der Shop hat es** (Entscheidung des Inhabers; Systemeinstellung oder `data-theme` auf `<html>`, nur am Bildschirm, Druck bleibt hell), **die Website nicht** (d97, Punkt 1 in Abschnitt 13). Wer es in einer weiteren App einschaltet, folgt den Schritten in `design-system/README.md` (Abschnitt "Dark scheme"). Kopf, Fuß und Hero (`--header-*`) sind in beiden Schemata dunkel.

### Flächen, Linien, Text

| Token | Hell | Dunkel | Wann |
| --- | --- | --- | --- |
| `--bg` | `#f8f9fa` | `#121212` | Seitenhintergrund |
| `--surface` | `#ffffff` | `#1e1e1e` | Karten, Panels, abwechselnde Abschnitte |
| `--surface-2` | `#f1f3f5` | `#2c2c2c` | vertiefte Flächen, Hover-Füllung, Consent-Box |
| `--line` | `#dee2e6` | `#3d3d3d` | Haarlinien und Kartenränder; dekorativ, keine Kontrastregel |
| `--line-strong` | `#7b848c` | `#7b848c` | Rand eines Bedienelements (Ghost-Button, Formularfeld), 3:1 |
| `--ink` | `#212529` | `#f8f9fa` | Fließtext |
| `--ink-muted` | `#495057` | `#ced4da` | Lead, Datum, Brotkrumen |
| `--ink-faint` | `#666e76` | `#9aa1a8` | Hinweistext, Platzhalter (Shop); besteht 4.5:1 auf `--surface`, `--bg`, `--surface-2` |

### Das Rot: Logo-Rot, UI-Akzent und Akzent-stark sind drei verschiedene Werte, nie vertauschen

| Rot | Wert | Wann | Wann nicht |
| --- | --- | --- | --- |
| Logo-Rot | Verlauf `#b90000` bis `#b20000` (aus der PNG gemessen, **kein Token**) | nur im Logo (die rote 1) | nie als UI-Farbe, nie nachfärben. Auf `#121212` hat es 2.73:1: Logos sind von WCAG-Kontrast ausgenommen, das ist so gewollt und kein Fehler, den man "korrigiert" |
| `--accent` | `#e63946` | Fokusring auf Flächen (hell), Balken der aktuellen Seite, Nicht-Text ab 3:1 | als Textfarbe: auf Weiß nur 4.17:1, auf `--bg` 3.95:1 |
| `--accent-strong` | `#c92a37` (dunkel `#ff6b78`) | Links, Eyebrows, kleine rote Flächen (Zähler-Badges) | als Füllung eines Buttons (dafür `--button-bg`); als Text auf der dunklen Chrome im hellen Schema: 3.45:1 (selbst berechnet, nicht in `pairs.json`); dort `--header-text` nehmen |
| `--accent-strong-hover` | `#a8222d` (dunkel `#ff8a94`) | Hover eines Links | als Button-Hover (dafür `--button-bg-hover`) |
| `--accent-ink` | `#ffffff` (dunkel `#121212`) | Beschriftung auf einer `--accent-strong`-Fläche (Zähler-Badge) | auf einem Button (dafür `--button-ink`) |
| `--button-bg` | `#c92a37` (dunkel gleich) | Füllung und Rand des Primär-Buttons, in beiden Schemata gleich wie auf der Website | als Textfarbe im dunklen Schema (dort ist Text `--accent-strong`) |
| `--button-bg-hover` | `#a8222d` (dunkel gleich) | Hover des Primär-Buttons, in beiden Schemata dunkler | |
| `--button-ink` | `#ffffff` (dunkel gleich) | Beschriftung des Primär-Buttons | |
| `--focus` | `#e63946` (dunkel `#ff6b78`) | Fokusring auf Flächen | |

Regel in einem Satz: `--accent` für Ring und Balken, `--accent-strong` für Text (im Dunkeln heller), `--button-*` für die Button-Füllung (in beiden Schemata gleich), das Logo-Rot nur im Logo.

### Status

| Token | Hell | Dunkel | Wann |
| --- | --- | --- | --- |
| `--ok`, `--ok-bg` | `#277c38`, `#ebfbee` | `#51cf66`, `#193420` | Status "verfügbar" |
| `--wait`, `--wait-bg` | `#a85700`, `#fff3bf` | `#fcc419`, `#3b2d0d` | Status "wartet" |

**Status-Kontrast (seit 1.2.0 gelöst):** `--ok` und `--wait` wurden im hellen Schema dunkler (`#2b8a3e` → `#277c38`, `#e67700` → `#a85700`): `--ok` auf `--ok-bg` 4.86:1, `--wait` auf `--wait-bg` 4.67:1, beide jetzt als Text zulässig und als Paare in `pairs.json` (hell und dunkel) geprüft. Der Zustand steht trotzdem immer auch im Wort (Abschnitt 6, Status-Badge).

### Dunkle Chrome (Kopf, Fuß, Hero), in beiden Schemata gleich

| Token | Wert | Wann |
| --- | --- | --- |
| `--header-bg` | `#121212` | Fläche von Kopf, Fuß, Hero |
| `--header-surface` | `#1e1e1e` | Menü-Panel |
| `--header-line` | `#333333` | Haarlinien |
| `--header-text` | `#ffffff` | Text |
| `--header-muted` | `#c2c2c2` | Nebentext |
| `--header-surface-2` | `#222222` | zweite Fläche in der dunklen Chrome (Shop) |
| `--header-accent` | `#ff6b78` | rote Schrift auf der dunklen Chrome (Shop-Filialwahl); statt `--accent-strong`, das dort nur 3.45:1 hat |
| `--header-line-strong` | `#6b6b6b` | Rand eines Bedienelements (Menü-Button, Ghost-Button), 3:1 |
| `--focus-on-dark` | `#ffffff` | Fokusring |
| `--header-hover` | `rgb(255 255 255 / 0.102)` | Hover-Füllung Ghost-Button |
| `--header-outline` | `rgb(255 255 255 / 0.502)` | Umriss eines Elements über einem Foto |

### Scrims (Abdunklung über Fotos)

`--scrim-12`, `-20`, `-31`, `-40`, `-70`, `-73`, `-85`, `-90`, `-94`: die Farbe von `--header-bg` mit der Deckkraft in Prozent im Namen. Nur als Verlauf zwischen Foto und Text (`--z-shade`); Beispiel Hero: Verlauf von `--scrim-31` über `--scrim-73` zu `--scrim-94`.

### Kontrastregeln (WCAG 2.2 AA, im Gate erzwungen)

| Was | Minimum | Quelle |
| --- | --- | --- |
| Text | 4.5:1 (großer Text, h1 auf Foto: 3:1) | `pairs.json`, Check `a11y`, Check `ui` für Text auf Fotos |
| Nicht-Text (Rand eines Bedienelements, Fokusring, Balken) | 3:1 | `pairs.json` |
| Dekoration (`--line`) | keine | |

Jedes der 51 Paare in `pairs.json` wird in beiden Schemata geprüft (`npm run check` im Design-System, `npm run a11y` in der Website). Ein neues Token mit Text- oder Randfunktion bekommt in derselben Änderung sein Paar. Auszug der Zahlen (hell, dunkel), die Regeln tragen:

| Paar | Min. | Hell | Dunkel |
| --- | --- | --- | --- |
| `--ink` auf `--bg` | 4.5 | 14.63 | 17.77 |
| `--ink-muted` auf `--surface-2` (schwächstes Textpaar) | 4.5 | 7.35 | 9.35 |
| `--accent-strong` auf `--surface-2` (schwächstes Link-Paar) | 4.5 | 4.88 | 5.07 |
| `--accent-ink` auf `--accent-strong` (Zähler-Badge) | 4.5 | 5.43 | 6.80 |
| `--button-ink` auf `--button-bg` / `--button-bg-hover` (Button) | 4.5 | 5.43 / 7.16 | 5.43 / 7.16 |
| `--button-bg` auf `--bg` / `--header-bg` (Füllung gegen die Fläche) | 3 | 5.15 / 3.45 | 3.45 / 3.45 |
| `--focus` auf `--bg` / `--surface` / `--surface-2` | 3 | 3.95 / 4.17 / 3.75 | 6.80 / 6.05 / 5.07 |
| `--line-strong` auf `--bg` / `--surface` / `--surface-2` | 3 | 3.61 / 3.80 / 3.42 | 4.93 / 4.38 / 3.67 |
| `--header-text` auf `--header-bg` | 4.5 | 18.73 | 18.73 |
| `--header-muted` auf `--header-surface` | 4.5 | 9.36 | 9.36 |
| `--accent` auf `--header-bg` (Balken im Menü) | 3 | 4.49 | 4.49 |
| `--header-line-strong` auf `--header-bg` | 3 | 3.52 | 3.52 |

Alle 51 Paare: `dist/tokens.md`.

## 4. Abstand, Radius, Tiefe, Bewegung, Ebenen, Breakpoints

| Token | Wert | Wann |
| --- | --- | --- |
| `--space-1` bis `--space-8` | 0.25, 0.5, 0.75, 1, 1.5, 2, 3, 4.5 rem | Abstände und Lücken. Beobachtet: Abschnitt `--space-7` (ab 48rem `--space-8`), Kartenpolster und Rasterlücke `--space-5`, Lücke zwischen Bedienelementen `--space-3` |
| `--radius` | 0.5rem | Buttons, Felder, Menü, Consent-Box |
| `--radius-lg` | 1rem | Karten, Fotos |
| `--radius-pill` | 999px | Pills (Markenliste), runde Buttons |
| `--container` | 72rem | Inhaltsbreite: `.container` ist `min(100% - 2rem, var(--container))` |
| `--header-h` | 4rem | Höhe des Kopfs |
| `--z-under` / `--z-shade` / `--z-raised` / `--z-header` / `--z-skip` | -2 / -1 / 2 / 50 / 100 | Foto hinter dem Text / Scrim / Bedienelement über dem Hero / Sticky-Kopf / Skip-Link |
| `--motion-slow` | 0.6s | Einblenden des Hero-Films |

- **Bekannte Abweichung:** Buttons und Pills tragen noch Rohwerte im Padding (0.55, 0.6, 0.7, 1.1, 1.4 rem). Sie werden nicht kopiert; wer ein neues Bedienelement baut, nimmt `--space-*`.
- **Tiefe:** keine Schatten. Tiefe entsteht durch `--surface` gegen `--bg` und eine Linie in `--line`. Einziger `box-shadow` ist der Balken der aktuellen Seite im Menü (`inset`, `--accent`). Ein Schatten wäre ein neues Token (vorgeschlagen: erst bei Bedarf).
- **Bewegung:** nur Opacity-Übergänge, ein Tempo (`--motion-slow`). Unter `prefers-reduced-motion: reduce` laufen Animationen und Übergänge praktisch nicht (`0.01ms`), das glatte Scrollen endet. Der Hero-Film hat eine Pausen-Taste (44 px).
- **Ebenen:** nur die fünf `--z-*`-Stufen, nie ein Rohwert. Kein Layer liegt über einem Bedienelement (Check `hit`): Foto-Boxen sind `--z-under`.
- **Breakpoints** sind **keine Tokens** (eine Media-Query kann kein `var()` lesen). Beobachtet: `48rem` ist die eine Layout-Schwelle (Menü, zweispaltige Blöcke, größerer Abschnittsabstand, Hero-Verlauf); `40rem` und `64rem` nur im Fußraster; dazu die Touch-Regel `(max-width: 47.99rem), (pointer: coarse)` für 44-px-Ziele. Mobile first. Der Check `design` erzwingt diese Liste heute nicht (Vorschlag, wenn der Shop mitzieht).

## 5. Schreibweise der Rezepte

Komponenten sind **CSS und dokumentiertes Markup, keine geteilten Framework-Komponenten**. Gemeinsames CSS lebt in `website/src/styles/base.css` (`.btn`, `.btn--ghost`, `.container`, `.section`, `.eyebrow`, `.tap`, `.skip-link`, `.visually-hidden`, `:focus-visible`); es wird heute noch nicht aus dem Design-System kopiert (geplant für Stage 2, wenn der Shop es braucht). Astro-spezifisch und nicht geteilt: `Header`, `Footer`, `Embed`, `HeroVideo`, `PostCard`, `StoreCard`, `ServiceBlock`. Die Rezepte unten beschreiben, was ein Nachbau (zum Beispiel in React/Tailwind) übernehmen muss; wo ein Rezept nur vorgeschlagen ist, steht es dabei.

## 6. Komponenten als Rezepte

### Button

| Variante | Rezept | Kontrast |
| --- | --- | --- |
| Primär (`.btn`) | Füllung und Rand `--button-bg`, Text `--button-ink`, hover Füllung und Rand `--button-bg-hover`; Inter 700, `--text-base`, `min-height: 3rem`, `--radius`, 2px Rand. In beiden Schemata gleich (Entscheidung des Inhabers, 2026-12-01) | Text 5.43:1 (hover 7.16:1), hell und dunkel |
| Sekundär (`.btn--ghost`) | transparent, Text `--ink`, Rand `--line-strong`; hover Füllung `--surface-2`, Rand `--ink` | Rand ab 3.42:1 |
| Auf Dunkel (`.dark .btn--ghost`) | Text `--header-text`, Rand `--header-line-strong`; hover Füllung `--header-hover`, Rand `--header-text`. Der Primär-Button bleibt auf Dunkel unverändert | Rand 3.52:1 |
| Deaktiviert (`.btn:disabled`, `[aria-disabled="true"]`; Shop) | Rand `--line`, Fläche `--surface-2`, Text `--ink-faint`, `cursor: not-allowed`; kein Hover | Text ab 4.5:1 (`--ink-faint` auf `--surface-2`); deaktivierte Bedienelemente sind von WCAG 1.4.3 und 1.4.11 ausgenommen |

Füllkontrast: die Füllung hat auf `--bg` und `--header-bg` mindestens 3:1 (in `pairs.json`), auf `--surface-2` im dunklen Schema nur 2.57:1. Das ist zulässig und kein Paar: ein beschrifteter Button wird an seiner Beschriftung erkannt, WCAG 1.4.11 verlangt für ihn keinen Füllkontrast.

Do:
- Pro Bereich ein Primär-Button; die Hauptaktion heißt "Termin buchen".
- Beschriftung: ein bis drei Wörter, Verb oder Ziel ("Termin buchen", "Zum Shop").
- Dunkle Fläche = Elternelement mit Klasse `dark`; der Ghost-Button schaltet selbst um.

Don't:
- Keinen Button in `--accent` füllen (weiße Schrift hätte nur 4.17:1).
- Kein Link als Button ohne `min-height` 44 px auf Touch.
- Kein Ghost-Button ohne sichtbaren Rand (der Rand trägt die 3:1-Regel).

### Link

`a` ist `--accent-strong`, hover `--accent-strong-hover`, `text-underline-offset: 0.15em`, **unterstrichen im Fließtext**. Eigenständige Links (Menü, Kartentitel) dürfen ohne Unterstrich stehen, wenn ihre Rolle aus der Anordnung klar ist (Kartentitel: `--ink`, Unterstrich bei hover).

Do: Linktext sagt das Ziel ("Datenschutzerklärung", nicht "hier"). Link allein in einer Zeile bekommt `.tap` (44 px auf Touch). `aria-current="page"` im Menü.
Don't: kein Link nur durch Farbe vom Text unterscheiden, wo er im Satz steht. Kein `target="_blank"` ohne Grund. Auf `--header-bg` nicht `--accent-strong` als Textfarbe (3.45:1), dort `--header-text`.

### Karte

`--surface` oder `--bg` mit Rand `1px solid --line`, `--radius-lg`, Inhalt mit `--space-5` Polster, Foto oben im Seitenverhältnis 3:2, `overflow: hidden`. Titel `--text-8`, Display 700, Link `--ink`.

Do: die ganze Karte hat genau einen Link (der Titel); Datum als `<time datetime>`; Foto mit `alt=""`, wenn der Titel dasselbe sagt (dekorativ).
Don't: keine Schatten; kein zweiter Button in der Karte; keine Kartenränder in `--line-strong` (das ist die Farbe für Bedienelemente).

### Pill (Marken- und Filterliste)

`--radius-pill`, Rand `1px solid --line`, Fläche `--bg`, Display 700 in `--text-6`, Lücken `--space-3`, in einer `<ul>`.

Do: reiner Text in der Schreibweise der Marke ("Cervélo"). Nur dann ein Link oder Button, wenn er wirklich etwas tut; dann 44 px hoch auf Touch.
Don't: keine Pill als Status (dafür das Badge); kein zweiter Rahmen oder Schatten um die Pill.

### Dunkle Chrome: Kopf und Fuß

Kopf: `--header-bg`, Unterkante `--header-line`, `position: sticky`, `--z-header`, Höhe `--header-h`, Logo 28 px hoch in einem 48-px-Ziel. Menü auf Phone: Popover-Panel (`--header-surface`), ab `48rem` eine Zeile. Aktuelle Seite: Balken in `--accent` (3 px). Der Shop-Link ist ein Primär-Button im Menü. Fuß: `--header-bg`, Spaltentitel in `--header-muted`, Text `--header-text`, Nebentext `--header-muted`, Linkzeilen 44 px hoch auf Touch.

Do: das Elternelement bekommt die Klasse `dark` (setzt Fokusring `--focus-on-dark` und den Ghost-Button um). Skip-Link als erstes Element der Seite. Menü ohne JavaScript (Popover).
Don't: keine eigenen Weißtöne und Grautöne; nur `--header-*`. Keinen Text direkt auf ein Foto im Kopf, ohne Scrim. Kopf und Fuß nicht an das helle/dunkle Schema binden (sie sind immer dunkel).

### Formularfeld (**vorgeschlagen**, noch kein Formular im Einsatz; abgeleitet aus der Fokus- und der 3:1-Regel)

| Teil | Rezept |
| --- | --- |
| Label | über dem Feld, immer sichtbar, Inter 700, `--ink`; kein Platzhalter als Label |
| Feld | Fläche `--surface`, Text `--ink`, Rand `1px solid --line-strong` (3.80:1 auf `--surface`), `--radius`, `min-height: 3rem`, `--text-base` |
| Fokus | der globale Ring (3px `--focus`, Abstand 3px), Rand wird `--ink` |
| Hilfetext | `--text-2`, `--ink-muted`, per `aria-describedby` am Feld |
| Fehler | Text nennt, was zu tun ist ("Bitte gib eine gültige E-Mail-Adresse an."), steht unter dem Feld, `aria-describedby` und `aria-invalid`; Farbe `--accent-strong` plus Symbol und Wort |

Do: natives `<label>`, `<input>`, `autocomplete`-Attribute und `type`; 16 px oder größer (kein iOS-Zoom); Pflichtfelder im Label benennen.
Don't: Rand in `--line` (nur 1.2 bis 1.3:1, selbst berechnet, und damit kein erkennbares Bedienelement); Fehler nur durch Farbe zeigen; Platzhalter statt Label.
Offen: es gibt noch kein Fehler-Token. Bis der Inhaber eines will, trägt `--accent-strong` Text und Symbol (5.15:1 auf `--bg`).

### Status-Badge (**vorgeschlagen**; Token vorhanden, im Einsatz nur im Shop-Entwurf)

Pill-Form (`--radius-pill`), Fläche `--ok-bg` oder `--wait-bg`, Text immer in `--ink`, davor ein kleiner Punkt in `--ok` oder `--wait`. Das Wort trägt die Bedeutung ("Verfügbar", "Wartet auf Rückmeldung").

Do: Wort plus Punkt; Text in `--ink` oder in `--ok`/`--wait` (beide seit 1.2.0 geprüft, Abschnitt 3); die gleiche Form für beide Zustände.
Don't: kein Status nur als Farbe; keine dritte Statusfarbe ohne neues Token und Paar in `pairs.json`.

### Consent-Box / Click-to-Load (`Embed`)

Box mit `--surface-2`, Rand `1px solid --line`, `--radius`; mittig ein Satz, der **Anbieter und IP-Übertragung nennt**, darunter ein Ghost-Button (Beschriftung nennt die Wirkung, zum Beispiel "Terminbuchung laden") und ein einfacher Link für Besucher ohne JavaScript. Der iframe liegt in einem `<template>`; vor dem Klick geht keine Anfrage an den Anbieter. Nach dem Klick geht der Fokus in das Iframe.

Do: Text `"{Gegenstand} wird von {Anbieter} bereitgestellt. Beim Laden verbindet sich dein Browser mit {Anbieter} und deine IP-Adresse wird übertragen."`; Seitenverhältnis und Mindesthöhe so, dass Text und Button immer hineinpassen; Alternativlink.
Don't: keinen Embed ohne Klick laden; den Satz mit Anbieter und IP-Übertragung nicht kürzen oder umformulieren, ohne dass die Rechtsprüfung ihn gesehen hat; keinen Banner oder Einwilligungstext erfinden: ob und wie die Einwilligung formuliert sein muss, entscheidet die Rechtsprüfung.

## 7. Bilder (nur technische Regeln)

| Regel | Wert |
| --- | --- |
| Format | AVIF und WebP über die Bild-Pipeline des Frameworks (`astro:assets`, `<Picture>`), JPEG nur als Quelle. AVIF-Qualität 45 |
| Größe | `width` und `height` gesetzt (kein Layout-Sprung); `widths` und `sizes` passend zum Layout (`website/src/lib/preload.ts`: Hero 640 bis 1920, Beitrag 480 bis 1440, Service 480 bis 1024) |
| Seitenverhältnis | 3:2 (Karten), 4:3 (Service-Blöcke, Embeds), 16:9 (Karte, Film); Hero auf dem Handy ein eigener Ausschnitt 4:5 |
| Laden | das Bild über dem Falz (LCP) `loading="eager"`, `fetchpriority="high"` und vorgeladen; alle anderen `lazy` |
| Alt-Text | ein deutscher Satz, der beschreibt, was man sieht ("Roter Messständer mit Messuhr"); nie ein Dateiname; `alt=""` nur, wenn das Bild nichts Eigenes sagt (Kartenbild neben dem Titel) |
| Text auf Foto | weißer Text nur mit Scrim aus den `--scrim-*`-Stufen, 4.5:1 (3:1 beim großen h1) gegen die hellste Stelle hinter dem Text, gemessen (Check `ui`) |
| Text im Foto | nie Text ins Foto einbacken (nicht lesbar skalierbar, nicht übersetzbar, nicht barrierefrei); Beschriftung gehört ins HTML |
| Menschen | nur mit vorliegender Einwilligung |
| Platzhalter | keine KI-erzeugten Platzhalterbilder im Produktivbetrieb (die Wireframe-JPGs bleiben in `wireframes/`) |

**Nicht Teil dieser Regeln:** der Foto-Stil (Licht, Orte, Retusche). Er lässt sich nicht aus Code ableiten und gehört dem Inhaber oder einem Designer (offen, Abschnitt 13, Punkt 4). Ebenfalls offen: die Rechte an den Studiofotos (`DAY2_*`).

**Icons** (vorgeschlagen, beobachtet an einem Icon): Inline-SVG, `currentColor`, 2 px Strich, 20 px, `aria-hidden="true"` neben sichtbarem Text. Kein Icon-Font. Eine offene Icon-Bibliothek erst wählen, wenn ein drittes Icon gebraucht wird.

## 8. Logo

Es gibt **kein Vektor-Original und kein Brand Book** (Antwort des Inhabers, 2026-11-30). Was es gibt: `website/src/assets/brand/logo-white.png` (1683 x 269, weiße Schrift, rote 1), `icon.png` (512, die rote 1), `og-default.png`, `public/favicon.ico` (rote 1 auf Schwarz) und im Shop zwei nachgezeichnete SVGs (der Arbeitsstand eines Vektors). Ein Redraw als Vektor samt Brand-Book-Seite steht als Aufgabe des Inhabers in `website/docs/TODO.md`.

| Version | Einsatz | Status |
| --- | --- | --- |
| Weiß mit roter 1 auf Dunkel (`logo-white.png`) | Kopf, Social-Vorschau (`og-default.png` auf `#121212`) | Entscheidung (im Einsatz) |
| Rote 1 allein (`icon.png`) | Favicon, App-Icons, Platz unter der Mindestgröße | Entscheidung (Favicon, d86) |
| Schwarz auf Hell | helle Flächen (Druck, Rechnung) | vorgeschlagen, existiert als Datei noch nicht |

| Regel | Wert | Status |
| --- | --- | --- |
| Schutzraum | rundum die Höhe der 1 | **vorgeschlagen, Designer bestätigt** |
| Mindestgröße | Wortmarke 20 px hoch am Bildschirm (heute im Kopf 28 px); darunter nur die rote 1 | **vorgeschlagen, Designer bestätigt** |
| Nie | die 1 umfärben, strecken, umranden, mit Effekt versehen; das Logo ohne Scrim auf ein Foto setzen; das Logo-Rot als UI-Farbe verwenden | Beobachtet, sinnvoll, bestätigt noch nicht |

## 9. Ton und Sprache

| Regel | Beispiel | Status |
| --- | --- | --- |
| "du" auf Website und im Shop | "Dein Browser verbindet sich …" | Entscheidung des Inhabers ("vorerst"); "Sie" in Checkout und Konto später prüfen, nicht blockierend |
| Klares Deutsch, kurze Sätze, aktive Verben | "Termin buchen", nicht "Terminvereinbarung durchführen" | Beobachtet |
| Hauptaktion "Termin buchen"; Beiträge heißen "Beiträge", nicht "Blog" (die URL bleibt `/blog/`) | | Beobachtet (d90) |
| Marken in ihrer Schreibweise | Cervélo | Beobachtet (d73) |
| Preis `1.299,00 €`, Datum `30.11.2026`, Zeit `Mo bis Fr 10 bis 18 Uhr` | | Vorgeschlagen |
| Keine Ersparnis- und Superlativ-Aussage ohne Beleg | | Entscheidung (Prinzip 3) |
| **Rechtstexte nur vom Anwalt.** Impressum, Datenschutz, Widerruf, AGB werden nie von uns formuliert und geändert | Texte kommen als Datei in `src/content/legal/` | Entscheidung |
| **Übernommene Texte werden nie abgetippt.** Was von der alten Seite stammt (Beiträge, Rechtstexte, Marken, Adressen), wird maschinell übernommen und gegen die Quelle verglichen, nicht neu getippt | | Entscheidung (Vorgehen der Migration) |

Don't: keine Anglizismen, wo ein deutsches Wort geläufig ist; keine Ausrufezeichen als Verkaufsdruck; keine Emojis in UI-Texten.

## 10. Barrierefreiheit (im Gate erzwungen, hier für Gestaltende)

| Regel | Wert | Wo geprüft |
| --- | --- | --- |
| Textkontrast | 4.5:1 (Abschnitt 3) | `a11y`, `design-system` `check` |
| Nicht-Text (Rand, Ring, Balken) | 3:1 | dieselben |
| Fokusring | immer sichtbar: `outline: 3px solid var(--focus)`, Abstand 3px; auf `.dark` `--focus-on-dark`. Nie `outline: none` ohne Ersatz | `ui` |
| Tippziele | mindestens 44 px (`2.75rem`) auf Phone und bei `pointer: coarse`; Ziel, nicht Glyphe | `ui`, `hit` |
| Bewegung | `prefers-reduced-motion` respektieren; ein Film hat eine Pausen-Taste | `ui` |
| Layout | kein horizontales Scrollen bei 320 px; lange deutsche Wörter trennen (`hyphens: auto`, `overflow-wrap: break-word`) | `ui` |
| Struktur | Landmarks (ein `main`, Kopf, Fuß), Skip-Link mit gültigem Ziel, Überschriften beginnen bei h1 und springen nicht abwärts | `a11y` |
| Ebenen | kein Foto, Scrim oder Layer über einem Link oder Button | `hit` |
| Native Elemente zuerst | ARIA nur, wo HTML nicht reicht (`aria-current`, `aria-describedby`) | Review |

## 11. Was NICHT im Design-System liegt

| Thema | Wer / wo |
| --- | --- |
| Foto-Stil, Fotorechte (`DAY2_*`), Auswahl der Bilder | Inhaber oder Designer |
| Rechtstexte (Impressum, Datenschutz, Widerruf, AGB) und die Entscheidung, ob ein Text ausreicht | Anwalt; Prüfung durch `legal-security-reviewer` ersetzt sie nicht |
| Logo-Vektor, Brand Book | offen (Abschnitt 8) |
| Inhalte der Seiten und Shop-Texte, Navigation, Produktdaten | die Apps |
| Admin (Medusa) und `tricon-mock` | bleiben auf ihren eigenen Oberflächen (Medusa UI, eigenes CSS) |
| Geteilte Framework-Komponenten, Storybook, Figma-Bibliothek | bewusst nicht gebaut (siehe Plan) |

## 12. Eine App übernimmt das System

1. In `design-system/scripts/sync.mjs` die App unter `APPS` eintragen (Zielordner, Dateien, optional Schriftenordner).
2. Synchronisieren: `design:sync` der App (Website) oder `node scripts/sync.mjs --app <name> [--fonts]`. Die App baut aus **ihrer eigenen Kopie**, nie aus einem Pfad außerhalb ihres Ordners (das Cloudflare-Pages-Projekt baut aus `website/`; der Watch-Pfad `design-system/**` ist ein Inhaber-Schritt).
3. `tokens.css` vor dem eigenen CSS importieren; Farbe, Schrift, Abstand, Radius, Ebene und Bewegung nur über `var(--...)`.
4. Ein `design`-Check im Gate der App (Vorbild: `website/tools/checks/design.mjs`): synchronisierte Dateien byte-gleich zur Quelle, kein Farbliteral, keine rohe Schriftgröße, kein `ch`, jedes `var()` definiert.
5. **Synchronisierte Dateien nie von Hand ändern.** Änderungen gehen in `tokens/tokens.json` (und `pairs.json`), dann `npm run build && npm run check`, dann in jeder App `design:sync` und deren Gate, **alles in einem Commit**. Weicht eine Kopie ab, scheitert der Check der App.
6. **Versionen** (`version` in `tokens.json`, `package.json`, `CHANGELOG.md`; steht im Kopf jeder erzeugten Datei):

| Änderung | Version |
| --- | --- |
| unsichtbarer Wertwechsel, der alle Checks besteht | Patch |
| neues Token, neue Ausgabe, neues Rezept | Minor |
| Umbenennung, Entfernung oder eine Änderung, die Besucher sehen (Schrift, Farbe, Radius) | Major |

7. Mit dem Dunkel-Schema: `tokens-dark.css` in die Sync-Liste, Theme-Schalter mit `data-theme`, jede Seite in Dunkel prüfen, Dunkel-Paare in den Check der App, `theme-color` für Dunkel, Entscheidung festhalten (README, Abschnitt "Dark scheme").

## 12a. Shop: Entscheidungen des Inhabers (2026-11-30, ergänzt 2026-12-01)

Website und Shop sollen gleich aussehen. Wo der Shop mehr braucht als die Website, gilt diese Liste; Details und die gemessenen Unterschiede:
`.working-files/design-system/gap-analysis.md`.

| Thema | Entscheidung |
| --- | --- |
| Fuß | dunkel wie die Website (Rezept "Dunkle Chrome"), auch im Shop |
| Kopf | dunkel; die Kategorie-Leiste unter dem Kopf ist ebenfalls dunkle Chrome (`--header-bg`, Text `--header-text`, aktive Kategorie mit dem `--accent`-Balken wie im Website-Menü) |
| Grundschrift | dieselbe Skala wie die Website: Fließtext `--text-base` (16 px), Nebentext nicht unter `--text-1`. Wird es auf Listen- und Checkout-Seiten zu groß, wird später nachjustiert (dann als Entscheidung hier) |
| Überschriften | Space Grotesk 700 wie auf der Website, dieselben Rollen (h1 `--text-h1`, h2 `--text-h2`, h3 `--text-9`, Kartentitel `--text-8`) |
| Eine Startkante | der Shop hat eine Kante für alles: den Seitenrand (1rem, ab 48rem 1.5rem). Kopf, Kategorie-Leiste, Fuß, Listen, Produktseite, Warenkorb, Checkout und Inhaltsseiten beginnen dort; kein zentrierter Container im Shop. Inhaltsseiten stehen linksbündig, Textblöcke begrenzen nur ihre Zeilenlänge (em). Die Website behält ihren `--container`; Shop und Website unterscheiden sich hier bewusst (Entscheidung des Inhabers, 2026-11-30, Variante B: mehr Produkte pro Zeile) |
| Markenzeile | über dem Produkttitel als Eyebrow wie auf der Website: Space Grotesk 700, Großbuchstaben, 0.14em, `--text-1`, `--accent-strong` |
| Ecken | nur `--radius`, `--radius-lg`, `--radius-pill`; Buttons nie eckig |
| Buttons | Rezept aus Abschnitt 6, Beschriftung ohne Schlusspunkt |
| Button-Farbe | der Primär-Button sieht in beiden Schemata aus wie auf der Website: Füllung `#c92a37`, hover `#a8222d`, weiße Schrift (`--button-*`, seit 1.3.0). Im dunklen Schema wird nur Linktext heller (`--accent-strong`); die roten Zähler-Badges (Warenkorb, Filter, Bestellstatus, Bauteil-Gruppe) bleiben vorerst auf `--accent-strong` (offen, Punkt 8 in Abschnitt 13) (2026-12-01) |
| Kaufbutton | Beschriftung ohne Preis ("In den Warenkorb"). Der Preis steht einmal, groß unter dem Produkttitel, live mit Variante und Aufpreis (`aria-live="polite"`), direkt darunter der PAngV-Hinweis "inkl. MwSt., zzgl. Versand"; in der mobilen Leiste Titel links und Preis rechts in einer Zeile (2026-12-01) |
| Größenwahl | Größe als eigene Option direkt über dem Kaufbutton (Reihenfolge Schaltung, Farbe, Upgrade Laufräder, Größe), Knöpfe wie die übrigen Optionen (44 px, `aria-pressed`), Werte in TriCon-Reihenfolge. Die Größe ist beim Öffnen nicht gewählt (außer bei nur einer Größe oder `?v_id=`); der Kaufbutton heißt dann "Größe wählen", bleibt aktiv und setzt beim Klick den Fokus auf die erste Größe, darunter "Bitte wähle eine Größe." (`role="status"`, `--accent-strong` plus Symbol). Zweite Zeile je Knopf nur bei Bedarf: Aufpreis, "ausverkauft" oder "nicht verfügbar" (bleibt wählbar). Der Preis gilt für die Teilauswahl ("ab" nur, wenn die passenden Varianten verschieden kosten). Unter dem PAngV-Hinweis "Material · ca. Gewicht", unter den Größen "Passt bei etwa … cm Körpergröße" mit Link zur Geometrie, wenn Daten da sind. Mobile Leiste: beide Knöpfe öffnen in diesem Zustand die Auswahl (2026-12-01) |
| Geometrietabelle | Abschnitt "Geometrie" in voller Breite: Größen als Spalten, erste Zeile Körpergröße, Einheit im Zeilenkopf, Zahlen de-DE mit Tabellenziffern; erste Spalte bleibt beim seitlichen Scrollen stehen, nur die Tabelle scrollt (fokussierbarer Bereich); Spalte der gewählten Größe wie ein gewählter Optionsknopf hinterlegt. Darunter die Quelle mit Stand. Die Abschnitte unter dem Kaufbereich (Beschreibung, Ausstattung, Herstellerinformationen, Geometrie, Versand & Rückgabe) sind offen, mit Ankerlinks; ein Abschnitt ohne Daten entfällt samt Link (2026-12-01) |
| Link zur Website | Logo führt zur Shop-Startseite; ein sichtbarer Link "Service & Termine" im Kopf, im mobilen Menü und im Fuß führt zur Website (Plan: `.working-files/shop-hero-and-website-link/plan.md`) |
| Hero | dasselbe Foto und dieselbe Abdunklung wie die Website (Poster des Films, auf dem Handy der Hochformat-Ausschnitt) |

## 13. Offene Punkte (Inhaber)

| # | Frage | Standard, bis es beantwortet ist |
| --- | --- | --- |
| 1 | Dunkles Schema auf der Website einschalten? (im Shop eingeschaltet, Entscheidung des Inhabers) | nein (d97); Werte bleiben definiert und geprüft |
| 2 | ~~Status-Farben im hellen Schema korrigieren~~ erledigt in 1.2.0 (Stage 2.2) | |
| 3 | Schutzraum und Mindestgröße des Logos bestätigen (Designer) | Vorschlag aus Abschnitt 8 |
| 4 | Foto-Stil und Rechte `DAY2_*` | nur technische Regeln |
| 5 | Fehler-Token und Formular-Rezept bestätigen | `--accent-strong` plus Symbol |
| 6 | Zahlen-, Datums- und Zeitformate bestätigen | Abschnitt 9 |
| 7 | Stage 1b: elf Schriftstufen auf etwa sieben | offen, Major-Version |
| 8 | Rote Zähler-Badges (Warenkorb, Filter, Bestellstatus, Bauteil-Gruppe) wie der Button auf `--button-*`? | nein: `--accent-strong`/`--accent-ink`, im dunklen Schema hellrot mit dunkler Schrift |

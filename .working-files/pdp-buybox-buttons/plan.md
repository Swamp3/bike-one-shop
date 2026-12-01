# Produktseite: Kaufbereich und Button-Farben (Plan, 2026-12-01)

Ausgangslage: offene, nicht committete Politur der Produktseite (siehe "Stand der offenen Änderungen").
Auftrag des Inhabers: Button-Farben (auch Hover) zwischen Website und Shop angleichen, fehlende Definition im Design-Guide ergänzen,
den Preis aus dem Kaufbutton nehmen und besser darstellen. Schatten-Token: ausdrücklich **nicht** jetzt (später entscheiden).

## 1. Befund Button-Farben

- Website (`website/src/styles/base.css`) und Shop (`globals.css`, `.btn`) benutzen dasselbe Rezept: Füllung `--accent-strong`,
  Hover `--accent-strong-hover`, Text `--accent-ink`.
- Die Website hat kein dunkles Schema (d97), der Shop schon (`tokens-dark.css`). Dort ist `--accent-strong` `#ff6b78` (hellrot),
  Hover `#ff8a94` (noch heller), Text `#121212`. Website überall: `#c92a37`, Hover `#a8222d` (dunkler), Text weiß.
  Ergebnis: im Shop bei System-Dunkel ein rosa Button mit schwarzer Schrift, Hover wird heller statt dunkler.
- Lücke im Guide: Abschnitt 6 sagt "Der Primär-Button bleibt auf Dunkel unverändert" (gemeint: auf der dunklen Chrome),
  aber nicht, was der Button im **dunklen Schema** tut. Weil Füllung und Linkfarbe dasselbe Token sind, wird die Füllung mit dem
  Link heller. Linktext braucht das hellere Rot (4.5:1 auf Dunkel), die Button-Füllung nicht (ihre Beschriftung trägt den Kontrast).
- Außerdem veraltet: Abschnitt 3 und 13 (Punkt 1) sagen "dunkles Schema in keiner App eingeschaltet"; laut README und `globals.css`
  hat der Shop es (Entscheidung des Inhabers). Der deaktivierte Button (Shop: `.btn:disabled`) ist im Guide nicht definiert.

## 2. Umsetzung Button-Farben (design-system 1.3.0, Minor: neue Token)

1. `design-system/tokens/tokens.json`, Gruppe `color`: drei neue Token, **gleicher Wert in beiden Schemata**:
   `button-bg` `#c92a37`, `button-bg-hover` `#a8222d`, `button-ink` `#ffffff` (jeweils `$extensions.mode.dark` = derselbe Wert,
   `$description` nennt den Grund: Füllung bleibt wie auf der Website, nur Linktext wird im Dunkeln heller).
2. `pairs.json`: `--button-ink` auf `--button-bg` (4.5) und auf `--button-bg-hover` (4.5); `--button-bg` auf `--bg` und auf
   `--header-bg` (3, Nicht-Text). Nicht als Paar: Füllung gegen `--surface-2` im Dunkeln (unter 3:1); die Beschriftung macht den
   Button erkennbar (WCAG 1.4.11 verlangt keinen Füllkontrast bei beschriftetem Button). Das steht als Satz im Guide.
3. `version` 1.3.0 in `tokens.json` und `package.json`, Eintrag in `CHANGELOG.md`. `npm run build && npm run check && npm test`.
4. Sync in beide Apps: `node scripts/sync.mjs --app storefront --fonts` und Website `npm run design:sync`.
5. Shop `globals.css`: `.btn` und `.btn:hover` auf die neuen Token (Tailwind-Preset-Klassen `bo-button-*` o. ä., Namen aus
   `dist/tailwind-preset.cjs` lesen). Ghost-Button und `.btn:disabled` bleiben.
6. Website `base.css`: `.btn` und `.btn:hover` ebenfalls auf `--button-*` (eine Definition für beide Apps; sichtbar unverändert,
   weil die Website nur das helle Schema hat).
7. Guide `design-system/docs/guidelines.md`:
   - Abschnitt 3, Tabelle "Das Rot": Zeilen für `--button-bg`, `--button-bg-hover`, `--button-ink`; Regel in einem Satz ergänzen
     (`--accent-strong` für Text, `--button-*` für die Button-Füllung).
   - Abschnitt 6, Button: Rezept auf `--button-*`; "in beiden Schemata gleich"; neuer Zustand **Deaktiviert** (Rand `--line`,
     Fläche `--surface-2`, Text `--ink-faint`, `cursor: not-allowed`, wie im Shop); Satz zum Füllkontrast (siehe 2).
   - Abschnitt 3 "Dunkles Schema" und Abschnitt 13 Punkt 1 an den README-Stand angleichen (im Shop eingeschaltet, Website nicht).
   - Abschnitt 12a: zwei Zeilen "Button-Farbe" und "Kaufbutton" (siehe 3), Datum 2026-12-01.
8. Nicht in diesem Schritt: rote Zähler-Badges (Warenkorb, Filter, Bestellstatus, `build-group-card`) nutzen weiter
   `--accent-strong` und sind im Dunkeln hellrot. Offene Frage an den Inhaber, ob sie wie der Button werden.

## 3. Kaufbereich: Preis aus dem Button

Heute (offene Änderung): Preis groß unter dem Titel **und** im Button ("In den Warenkorb — 3.500,00 €"). Doppelt, Button-Text
zu lang (Guide: ein bis drei Wörter). Das Wireframe hatte den Preis im Button; der Inhaber entscheidet jetzt dagegen.

Ziel:

```
WILIER
Wilier Adlar
3.500,00 €                      <- einmal, live (Variante + Laufrad-Aufpreis), aria-live="polite"
inkl. MwSt., zzgl. Versand      <- PAngV-Hinweis direkt am Preis
SCHALTUNG   [GRX 610] [GRX Di2] [SRAM Rival]
FARBE       (o) (o)
UPGRADE LAUFRÄDER [Standard] [Zipp XPLR]
[        In den Warenkorb        ]
```

1. `product-actions/index.tsx`: Button-Beschriftung ohne Preis ("In den Warenkorb"); übrige Zustände unverändert
   ("Größe wählen", "Ausverkauft", "Wird hinzugefügt …"). Preisblock bekommt `aria-live="polite"`, damit ein Wechsel des
   Laufradsatzes angesagt wird. "ab " bleibt, solange keine Variante gewählt ist.
2. `product-actions/mobile-actions.tsx`, die Leiste unten: erste Zeile Titel links (abgeschnitten mit `truncate`) und Preis rechts
   (fett, Tabellenziffern), darunter der PAngV-Hinweis; Buttons unverändert ("In den Warenkorb" ohne Preis gibt es dort schon).
3. Kein zusätzlicher Aufpreis-Text unter dem Preis: die Laufrad-Auswahl zeigt den Aufpreis schon je Option.

## 3a. Aufpreis je Option sichtbar machen (Nachtrag 2026-12-01)

Befund: beim Wilier Adlar sind "Schaltung" und "Upgrade Laufräder" normale Varianten-Optionen (nicht der Laufradsatz-Slot aus
`product.metadata.configurable_slots`, der zeigt Aufpreise schon). Preise der Varianten: GRX 610 + Standard 3.500 €, GRX Di2 oder
SRAM Rival je + 1.000 €, Zipp XPLR + 1.000 €, Farbe ohne Unterschied. `OptionSelect` zeigt nur den Namen, man sieht nicht, was eine
Wahl kostet; nur die Summe ändert sich.

Regel (ehrlich, aus echten Variantenpreisen, nie gespeicherte Deltas):
- Für jede Option und jeden Wert: Preis der Variante mit diesem Wert und den **übrigen aktuellen** Auswahlen. Bezug ist der
  günstigste Wert dieser Option bei denselben übrigen Auswahlen. Unterschied > 0: "+ 1.000 €" (Format wie `configurable-slot-select`,
  `convertToLocale`, ohne Nachkommastellen); Unterschied 0: nichts. Kein Wert der Option hat einen Unterschied: nichts anzeigen.
  Dadurch bleibt "Zipp XPLR + 1.000 €" stehen, auch wenn Zipp gewählt ist (keine Vorzeichenwechsel), und die Summe oben zeigt den Stand.
- Gibt es zu einem Wert keine Variante mit den übrigen Auswahlen, keinen Aufpreis zeigen (Verfügbarkeit ist nicht Teil dieser Aufgabe).
- Keine Aufschlüsselung der Summe ("Grundpreis + Upgrades"): sie wäre nur richtig, wenn Preise additiv sind, das ist nicht garantiert.

Umsetzung:
1. Berechnung einmal in `product-actions/index.tsx` (`useMemo` über `product.variants`, `options`), Ergebnis je Option-ID:
   `Record<value, string>` mit dem formatierten Aufpreis. An `OptionSelect` und über `MobileActions` an dessen `OptionSelect` geben.
2. `option-select.tsx`: Knopf zweizeilig, wenn ein Aufpreis da ist: Wert, darunter Aufpreis in `text-bo-1`, Tabellenziffern;
   nicht gewählt `text-bo-ink-muted`, gewählt in der Knopffarbe. Vor dem Betrag `<span className="sr-only">Aufpreis </span>`.
   Knöpfe einer Option behalten dieselbe Höhe (Knopf ohne Aufpreis nicht kleiner als die anderen).
3. `color-swatch-select.tsx`: nur wenn eine Farbe einen Aufpreis hat, ihn hinter dem Farbnamen in der Überschrift zeigen
   ("— Stone Dark - Glossy, + 200 €"). Heute bei keinem Rad der Fall; kein eigener Aufwand darüber hinaus.
4. Prüfen: `/de/products/wilier-adlar?v_id=variant_01M7APG0R27DA1ESKC2Y3JM7PK` zeigt bei Schaltung "GRX Di2 + 1.000 €",
   "SRAM Rival + 1.000 €", bei Laufrädern "Zipp XPLR + 1.000 €", Standard und GRX 610 ohne Betrag; Summe oben 4.500,00 €.
   Ein kleiner Test oder Self-Check der Berechnung (inklusive fehlender Kombination und Option ohne Unterschiede).

## 4. Stand der offenen Änderungen (geprüft: behalten)

Behalten: Preis unter Titel, Fotofläche `.photo-well`, Pfeile ohne Schatten, Vorschaubilder `object-contain`, Optionsknöpfe in
umbrechender Reihe mit 44 px und `aria-pressed`, Info-Zeilen, Beschreibung vor technischen Daten, zwei Spalten ab 48rem,
Versand-Karten nach Kartenrezept, Brotkrumen als `nav`/`ol`, Schließen-Label und Scrim im mobilen Dialog, Baseline 1.

Eine Korrektur: der Fokusring der Galerie-Vorschaubilder (3px, Abstand 3px) wird von der `overflow-x-auto`-Reihe oben und unten
abgeschnitten. Fix: der Reihe Innenabstand geben (z. B. `p-1.5 -m-1.5`) oder den Ring nach innen legen
(`focus-visible:-outline-offset-[3px]`), am Screenshot mit Tastatur-Fokus prüfen.

## 5. `make down` stoppt die Dev-Server nicht

`make down` ist nur `docker compose down` (Postgres, Redis). Backend (:9000), Storefront (:8000) und TriCon-Mock (:3001) laufen im
Prozess von `make dev` und enden nur mit Strg+C in dessen Terminal. Ergänzung: Ziel `make stop` im `Makefile`, das die Prozesse
auf 8000, 9000 und 3001 beendet und danach `down` ausführt; `make help` zeigt es. `down` bleibt, wie es ist.

## 6. Prüfen

- `design-system`: `npm run build && npm run check && npm test`.
- Shop (`backend/apps/storefront`): `npm run design`, `npx tsc --noEmit`, `npx next lint` für die geänderten Dateien.
- Website: `make web-gates` (Build, Verify, Test), weil `tokens.css` und `base.css` sich ändern.
- Screenshots der Produktseite `/de/products/wilier-adlar` bei 1440 und 390 px, hell und dunkel: Button-Farbe und Hover
  gleich wie die Website, Preis einmal, Button-Text ohne Preis, mobile Leiste mit Titel und Preis in einer Zeile.
- Vor dem Merge: `legal-security-reviewer` (Preisdarstellung, PAngV-Hinweis).

Nach Abschluss: Entscheidungen stehen im Guide (12a); dieser Ordner wird gelöscht.

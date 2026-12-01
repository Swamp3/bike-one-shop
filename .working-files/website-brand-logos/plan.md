# Website: Markenlogos statt Namen im Abschnitt "Starke Marken" (Plan, 2026-12-01)

## Ausgangslage

- `website/src/pages/index.astro:77-86`: Abschnitt "Starke Marken", die sieben Namen aus `src/content/brands.json`
  (Trek, Specialized, Cervélo, Pinarello, Ridley, Wilier, Factor) als Pills (`.brands`, Zeile 131-132).
- Decision d33: die Partner- und Markenlogos der alten Seite wurden bewusst nicht übernommen ("need confirmed alt texts").
- Die alte WordPress-Seite hatte Markenlogos (`website/.conversion/media-cache/wp-content/uploads/2025/0x/`): Cervelo-Logo.wine,
  imgbin-specialized…, Ridley_Logo-scaled.jpg, Wilier_triestina_logo.png, factor-bike-logo.png. Herkunft sind Logo-Sammelseiten
  (logo.wine, imgbin), Rasterbilder, Lizenz unklar. **Nicht verwenden.**
- Logo-Sammelseiten (seeklogo, logotyp.us, vectorseek, cdnlogo) erlauben meist keine kommerzielle Nutzung. **Nicht verwenden.**

## Woher die Logos kommen (Inhaber-Aufgabe, BikeOne ist Händler)

Offizielle Quellen, gefunden am 2026-12-01; Dateien als SVG (Vektor) anfragen oder laden, mit Nutzungsbedingungen:

| Marke | Quelle |
| --- | --- |
| Trek | Brand Guidelines mit Logo-Downloads: https://www.trekbikes.com/us/en_US/trek-bicycle-brand-guidelines/ (dort auch das "Trek Authorized Retailer"-Logo); Kontakt brand@trekbikes.com. Regel dort: Logo nicht lokalisieren oder verändern |
| Specialized | kein öffentlicher Download gefunden; Händlerportal oder Presse (https://www.specialized.com/de/de/press) |
| Cervélo | kein öffentlicher Download gefunden; Händlerportal / Pon.Bike (https://pon.bike/brands/cervelo) |
| Pinarello | kein öffentlicher Download gefunden; Händlerportal oder direkt anfragen |
| Ridley | B2B-Portal (in der Navigation von ridley-bikes.com) oder Marketing direkt |
| Wilier | Press Center https://discover.wilier.com/press-center (kein Logo-Download gesehen), sonst anfragen |
| Factor | Media-Seite https://media.factorbikes.com/ (Media Kits je Meldung), Kontakt media@factorbikes.com |

Pro Logo festhalten: Datei, Quelle (URL oder Mail), Datum, Nutzungsbedingungen, ob einfarbige Varianten erlaubt sind.
Die Anfrage per Mail kann ich vorformulieren (ein Text für alle sieben, als Händler).

## Gestaltung

### Gleiche Größe (optisch, nicht rechnerisch)

Logos haben sehr unterschiedliche Seitenverhältnisse (Trek kompakt, Specialized und Pinarello lang, Wilier mit Hellebarde).
Gleiche Höhe lässt lange Logos riesig wirken, gleiche Breite macht kompakte winzig. Regel: **gleiche Fläche**.

- Jedes Logo als SVG mit `viewBox`. Seitenverhältnis `a = w / h`.
- Höhe `h = sqrt(F / a)`, Breite `w = a * h`, mit einer Zielfläche `F` (Vorschlag: 4 rem², also z. B. 4 rem x 1 rem bei a = 4),
  gedeckelt auf die Zellbreite. Berechnet beim Build in Astro aus der `viewBox`, kein JavaScript im Browser.
- Optische Korrektur je Logo: optionales Feld `scale` in `brands.json` (Standard 1, z. B. 0.9 für sehr fette Schriftzüge).
  Wird am Screenshot eingestellt, nicht geraten.

### Farbe

Vorschlag: **alle einfarbig in `--ink`** (auf `--surface` des Abschnitts `alt`), über `fill="currentColor"`.
Einheitlich, ruhig (Prinzip 4: Rot ist Signal, nicht Dekoration), passt in beiden Schemata (das dunkle Schema betrifft die
Website heute nicht).

Farbverlauf: **nicht empfohlen.** Markenrichtlinien verbieten in der Regel das Umfärben oder Verändern des Logos (Trek
ausdrücklich); einfarbig Schwarz oder Weiß ist dagegen fast immer erlaubt. Ein Verlauf über fremde Markenzeichen ist ein
Risiko gegenüber den Herstellern, deren Händler BikeOne ist. Wenn gewünscht, ein Verlauf nur im Hintergrund des Abschnitts,
nicht in den Logos (dann neues Token und Kontrastprüfung).

Alternative B: Originalfarben je Marke (nur wenn alle Richtlinien das so verlangen); wirkt bunter und unruhiger.

### Layout

- Raster statt Pills: `grid-template-columns: repeat(auto-fit, minmax(min(100%, 9rem), 1fr))`, Zellen gleich hoch,
  Logo mittig, Lücke `--space-5`. Telefon: 2 Spalten, ab 48rem 4, ab 64rem 7 in einer Reihe.
- Keine Karten oder Rahmen um die Logos (die Fläche des Abschnitts reicht), keine Schatten.
- Keine Links (heute auch nicht). Später, wenn der Shop stabile Marken-URLs hat (website `docs/TODO.md`, Shop deep links),
  kann jedes Logo auf die Markenseite im Shop zeigen; dann 44 px Ziel und Fokusring.

### Barrierefreiheit

- `<ul>` bleibt, je `<li>` ein inline `<svg role="img" aria-label="Trek">` mit `<title>Trek</title>`; der Name aus `brands.json`.
- Logos sind von der Kontrastregel ausgenommen, `--ink` auf `--surface` hat trotzdem 15:1.

## Umsetzung (ein Durchgang, wenn die Dateien da sind)

1. Dateien nach `website/src/assets/brand-logos/<id>.svg`, mit SVGO bereinigt (keine eingebetteten Bilder, Fonts, Skripte,
   Event-Attribute; Farben auf `currentColor`), Quelle und Datum in `website/src/assets/brand-logos/SOURCES.md`.
2. `brands.json`: je Marke `logo` (Dateiname) und optional `scale`; Schema in `src/content.config.ts` erweitern.
3. Komponente `src/components/BrandLogo.astro`: liest die Datei zur Build-Zeit, prüft `viewBox`, rechnet Breite und Höhe
   (Flächenregel), gibt inline SVG mit `role="img"`, `aria-label`, `width`/`height` aus (kein Layout-Sprung).
4. `index.astro`: Pills durch das Raster mit `BrandLogo` ersetzen; CSS nur mit Tokens.
5. Check: jede Marke in `brands.json` hat ein Logo, jede Datei hat `viewBox`, kein `<script>`, `<image>`, `on*`-Attribut,
   keine externe URL; einbinden in die vorhandenen Checks (`design` oder `a11y`) statt eines neuen Werkzeugs.
6. Doku: Entscheidung im Ledger (`docs/plan.md` und `node scripts/state.mjs --dir . decision ...`), d33 nennt die Logos als
   ersetzt; `docs/redesign.md` Abschnitt Startseite.
7. Prüfen: `make web-gates`; Screenshot der Startseite bei 390, 768, 1440 px; HTML-Größe der Startseite vorher/nachher
   (inline SVGs, Ziel: unter 15 KB für alle sieben zusammen nach SVGO).
8. `legal-security-reviewer`: Nutzung fremder Markenzeichen durch einen Händler, Quellen und Bedingungen in `SOURCES.md`.

Ohne die offiziellen Dateien wird nichts eingebaut; Platzhalter-Logos aus Sammelseiten gehen nicht live.

## Offene Fragen an den Inhaber (Vorschlag in Klammern)

1. Einfarbig oder Originalfarben? (einfarbig `--ink`; kein Verlauf in den Logos)
2. Wer besorgt die Dateien? (Inhaber über die Händlerportale; ich formuliere die Anfrage)
3. Logos später als Links zum Shop? (ja, sobald der Shop Marken-URLs hat)
4. Dieselben Logos auch im Shop (Fuß "Marken", Produktseite über dem Titel statt der Markenzeile)? (später, eigener Plan;
   die Dateien dann ins Design-System statt in die Website)

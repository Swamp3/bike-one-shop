# Produktseite: Rahmengrößen, Geometrie, Ausstattung aus TriCon; Galerie-Fehler (Plan, 2026-12-01)

Auftrag des Inhabers (2026-12-01, bindend):
- Rahmengrößen werden im Shop gewählt: die Größe ist Teil der Variante, die gekauft wird.
- TriCon/Tridata ist die Quelle. Größen und alle Produktdetails (Geometrie, Ausstattung, Gewichte, Beschreibungen, soweit vorhanden)
  kommen aus Tridata nach Medusa, nicht von Hand im Shop getippt.
- Layout-Vorbild: Canyon-Produktseite (Größenwahl 2XS bis 2XL, Kaufbutton "Wähle Rahmengröße" bis eine Größe gewählt ist,
  Geometrietabelle mit Größen als Spalten, Ausstattung in Gruppen, Gewicht und Material beim Preis, Anker-Navigation).
- Zusätzlich: Fehler auf `/de/products/cervelo-s5`, die Galerie wechselt die Fotos nicht, wenn die Schaltung wechselt.

Dieser Plan ersetzt `.working-files/tridata-variant-sync/plan.md` (Entscheidungen vom 2026-11-17 sind hier übernommen, der Ordner
wird in Schritt 9 gelöscht). Nichts davon ist umgesetzt; dieser Lauf war nur Planung.

---

## Teil A: Größen, Geometrie, Ausstattung, Beschreibung

### A1. Befund (mit Belegen)

**Shop-Daten heute** (Store API, `GET /store/products?limit=200`, und Postgres, nur lesend, 2026-12-01):
- 44 veröffentlichte Produkte, 287 Varianten. Optionstitel: `Schaltung` (44), `Farbe` (44), `Upgrade Laufräder` (1). Keine
  Größen-Option. In der DB gibt es außerdem 7 Entwurfs-Produkte aus dem alten Seed (`*-seed`, `trek-domane-sl-6`,
  `specialized-stumpjumper`, `miche-wheelset`, `zipp-303-xplr-s`), eines davon mit `Frame Size`.
- Alle 287 Varianten haben **keine SKU** und `manage_inventory=false` (immer kaufbar). Nur die 62 Varianten der 7 Entwürfe
  verwalten Bestand.
- `description` leer bei allen 44, `weight` leer bei allen 44, `material` gesetzt bei allen 44 (aus Woo "Rahmen Material",
  `import-woo-catalog.ts:243`). Produkt-Metadaten: nur `woo_id`, `woo_slug`, `color_swatches`, `color_swatches_source`.
- `tridata_product_map`: 62 Zeilen, **alle** auf den 7 Entwürfen. Kein einziges veröffentlichtes Produkt ist mit TriCon verknüpft.
- Bestellungen: 21 Bestellungen, 22 Positionen (Testdaten; Positionen auf `trek-madone-domane-sl`, `factor-hanzo`, Seed-Produkten).
  62 offene Warenkörbe mit 80 Positionen (Entwicklung).
- `product_option_value` hat eine Spalte `rank` (Store API liefert sie mit), damit lässt sich die Größen-Reihenfolge speichern.
- Medusa 2.21.1 prüft beim Anlegen/Ändern mit `variants`, dass jede Variante einen Wert für jede Option hat
  (`@medusajs/product/dist/services/product-module-service.js:1523-1535`, `:1654-1657`).

**Woo-Import** (`backend/apps/backend/src/scripts/import-woo-catalog.ts`): `OPTION_ORDER` kennt `"Größe"` schon (`:70`), Woo
lieferte aber keine; Varianten mit `manage_inventory: false` (`:303`); Bilder werden nur mit `option_title: "Farbe"` markiert
(`:273-281`); jede Variante wird über `batchVariantImagesWorkflow` mit ihrem Foto verknüpft (`:333-344`).

**Was TriCon liefern kann** (Quelle: `planning/3-Architecture_Tech_Stack/tricon-interface-reference.html`, eingebettetes
`window.__TRICON_DATA__`, 44 Funktionen; das ist Dokumentation, kein getesteter Zugang):

| Bereich | Bestätigt durch die Referenz | Nicht vorhanden |
| --- | --- | --- |
| Größe/Farbe je Variante | `DownloadGrFaKombi`: `ArtikelGrFaKombiID`, `Artikel`, `Groesse` (GUID), `Farbe` (GUID), `Artikelnummer`, `EAN`, `Barcode`, `FarbeBezeichnung`, `GroesseBezeichnung`, `LastChange`. Nur wenn das "Größen Farben Modul" in TriBike aktiv ist | Preis, Gewicht, Text, Bild je Kombi |
| Größen-Stammdaten | `DownloadGroesse`: `GroesseID`, `Bezeichnung`, `Positionsnummer` ("sort order ... e.g. S, M, L") | Körpergröße, Maße |
| Artikel (Modell/Ausstattung) | `DownloadArtikel(All)`: u. a. `ArtikelName`, `ArtikelBeschreibung`, `Kurzbeschreibung`, `I_Beschreibung`, `I_Beschreibung1..3`, `I_TextBezeichnung1..3`, `Bezeichnung2/3`, `Gewicht` (double, Einheit nicht dokumentiert), `Hersteller`, `Herstellernummer`, `HerstellerEAN`, `Modelljahr`, `Warengruppe`, `Kategorien`, `ArtikelKlassifizierung1..3`, `MetaTitel/-Beschreibung/-Keywords`, `UVP`, `I_VKbrutto`, `I_NurAbholung` | Geometrie, strukturierte Ausstattungsliste (Bauteile mit Gruppen), Material, Gewicht je Größe |
| Bilder | `DownloadArtikelbild(ByArtikel)`: `Artikelnummer`, `Image` (URL-Pfad), `Description`, `LastChange` | Zuordnung zu Farbe oder Kombi |
| Merkmale/Attribute | keine Funktion (Suche nach "Merkmal", "Attribut", "Geometr" in der Referenz: kein Treffer) | |

Folgerung: **Geometrie und eine gegliederte Ausstattung liefert TriCon nicht.** Größen (mit Reihenfolge), Beschreibungstexte,
Gewicht (eine Zahl je Artikel), Hersteller, Modelljahr sind als Felder bestätigt. Ob BikeOne sie in TriBike befüllt, in welchem
Format (Klartext oder HTML), in welcher Einheit (`Gewicht` vermutlich kg) und wie Größen und Farben benannt sind, ist erst mit
echten Zugangsdaten zu klären. Ebenso offen: ob BikeOne die Freitextfelder `I_Beschreibung1..3` für Web-Inhalte nutzt (dort könnte
eine Ausstattungsliste stehen, aber das wäre Tipparbeit in TriBike und ein vereinbartes Format).

**Was der Mock heute kann** (`backend/apps/tricon-mock`, README: 12 von 44 Funktionen):
- `DownloadGrFaKombi` mit `FarbeBezeichnung`/`GroesseBezeichnung` ist da (`src/soap.ts:217`), `DownloadGroesse` nicht.
- Der Seed (`seed/catalog.json`) ist veraltet: 7 Produkte aus dem alten Seed (Optionen `Farbe`, `Frame Size`, `Schaltung`),
  `GET :3001/api/items` liefert 7 Artikel, Stand `seededAt 2026-10-29`. Die 44 Woo-Produkte kennt der Mock nicht.
- Größen kommen nur aus einer Shop-Option, deren Titel auf `/gr(ö|oe)(ss|ß)e|size|rahmen/i` passt (`src/seed-data.ts:110`,
  `:206-217`). Artikeltexte kommen aus `product.description` (`:168`, `:178`), also leer. `Gewicht` gibt es nur als Feldname
  (`src/reference-fields.ts:26`).
- Vertrag (`tricon-mock-contract.md`, "Catalog model"): ein Artikel je Medusa-Produkt, Kombi je Variante, Abgleich über
  `Kombi.Artikelnummer = SKU`. Der Shop-Client mappt bei Kombis nur die Felder in `src/lib/tridata/types.ts:22-33`
  (`client.ts:83-94`), nicht `Groesse`/`Farbe`; bei Artikeln keine Texte, kein Gewicht (`client.ts:67-80`).

**Shop-Sync heute** (`backend/apps/backend/src/workflows/tridata/`): `link-products` lädt Artikel + Kombis und verknüpft nur
vorhandene Varianten über die SKU (`helpers/match-products.ts`, `steps/link-products.ts:130-145`). Es legt keine Varianten an und
schreibt keine Produktdaten. Gestartet wird es nur aus dem Admin (`api/admin/tridata/link-products/route.ts`), es gibt keinen Job.

**Wichtiger Modellbefund:** Kombis haben **keinen Preis** (nur `Artikel.I_VKbrutto`). Im Shop unterscheiden sich die Preise je
Schaltung um bis zu tausende Euro (z. B. Wilier Adlar, `.working-files/pdp-buybox-buttons/plan.md` 3a). Das passt nur, wenn
in TriBike jede Ausstattung (Schaltung) ein eigener Artikel mit Kombis Farbe x Größe ist. Der Vertrag "ein Artikel je Produkt"
trägt das nicht. Annahme dieses Plans (offene Frage 1): **ein Medusa-Produkt = ein Modell, gespeist von mehreren TriBike-Artikeln
(einer je Schaltung), Variante = Kombi.** Das deckt sich mit der Entscheidung vom 2026-11-17 ("Schaltung bleibt im Shop, nicht in
der Kombi").

**Produktseite heute** (`backend/apps/storefront/src/modules/products/`):
- `components/bikeone-spec-table/index.tsx:12-18` sucht eine Option `"Frame Size"`, die kein Produkt hat; Zeilen nur Marke,
  Rahmengrößen, Gewicht (`product.weight / 1000`, also Gramm), Material.
- `components/manufacturer-info/index.tsx:31-35`: GPSR aus `collection.metadata`, Sicherheitshinweise aus `product.metadata`.
- `templates/index.tsx:142-151`: Beschreibung nur, wenn `product.description` gesetzt ist (nie der Fall); `:154-164`
  "Technische Daten" und "Herstellerinformationen" zweispaltig.
- `components/product-options-context/index.tsx:46-54`, `:71-73`: wählt beim Öffnen die günstigste Variante komplett vor; mit
  Größen wäre damit auch eine Größe vorgewählt (Canyon: keine).
- `components/product-actions/index.tsx:255-264`: Kaufbutton zeigt "Größe wählen" und ist deaktiviert, solange keine Variante
  passt; `:276` "ab " vor dem günstigsten Preis aller Varianten. `mobile-actions.tsx:118-136` dasselbe in der Leiste.
- `option-select.tsx:42`: Optionsknöpfe haben schon `min-h-11` (44 px), `aria-pressed`, zweite Zeile für Aufpreis.
- `src/lib/util/option-surcharges.ts:20-29`: Aufpreis nur bei exakt passender Variante. Ohne gewählte Größe passt keine, dann
  verschwinden alle Aufpreise (Schaltung). Muss mitgeändert werden.
- `src/lib/data/products.ts:80` lädt `*variants.images`, `*variants.options`, `+variants.inventory_quantity`, `+metadata`.

### A2. Datenmodell: Größe als Option, Varianten, Abgleich mit Tridata

**Optionen je Fahrrad-Produkt:** `Schaltung` (wie heute, Shop-Seite), `Farbe` (= `Kombi.FarbeBezeichnung`), `Größe`
(= `Kombi.GroesseBezeichnung`, Titel genau "Größe" wie in `OPTION_ORDER`). Weitere Shop-Achsen (Adlar: `Upgrade Laufräder`)
bleiben wie Schaltung Shop-Achsen. Größenwerte unverändert übernommen (nur `trim`), `rank` = `Groesse.Positionsnummer`
(`DownloadGroesse`); ohne Positionsnummer: Reihenfolge der ersten Lieferung.

**Variante = eine Kombi.** `sku = Kombi.Artikelnummer` (bleibt der Abgleichsschlüssel, `match-products.ts` unverändert),
`ean = Kombi.EAN`, `barcode = Kombi.Barcode`, Titel `"<Schaltung> / <Farbe> / <Größe>"`, `manage_inventory=true`,
`allow_backorder=false`, Inventar-Artikel vorhanden (sonst schreibt der Bestandsabgleich nichts; er legt fehlende Lagerstände
selbst an, `workflows/tridata/sync-stock.ts:25`).

**Zuordnung Artikel -> Produkt + Shop-Achsen:** TriBike kennt die Gruppierung des Shops nicht. Sie steht einmal je Produkt in
`product.metadata.tridata_artikel` (im Admin als JSON editierbar, keine neue Tabelle):

```json
{
  "tridata_artikel": {
    "S5-FORCE-2026": { "Schaltung": "SRAM Force" },
    "S5-ULTEGRA-DI2-2026": { "Schaltung": "Shimano Ultegra Di2" }
  }
}
```

Schlüssel = `Artikel.ArtikelNummer` (lesbar; der Sync löst ihn zur `ArtikelID` auf). Wert = die Werte der Shop-Achsen, die
dieser Artikel festlegt. Ein Produkt ohne Shop-Achsen hat `{ "<ArtikelNummer>": {} }`. Der Sync meldet: Artikel, die zwei
Produkten zugeordnet sind (Konflikt, nichts tun), zugeordnete Artikel, die TriCon nicht liefert, und TriCon-Artikel ohne
Zuordnung (Liste im Ergebnis; anlegen neuer Produkte daraus ist nicht Teil dieses Plans, siehe "Nicht im Umfang").
Für die Entwicklung schreibt ein Skript die Zuordnung aus dem Mock (Schritt 4); bei echten Daten trägt BikeOne sie einmal je
Modell ein (offene Frage 2).

**Bestehende Varianten (kein Datenverlust, Variante wird weiterverwendet):** Heute gibt es je Produkt Varianten
Schaltung x Farbe ohne Größe. Je solcher Variante liefert TriCon mehrere Kombis (eine je Größe). Regel:
1. Die vorhandene Variante übernimmt die Kombi mit der **kleinsten Positionsnummer** (erste Größe): bekommt `Größe`, SKU, EAN,
   Bestandsverwaltung. Ihre ID bleibt, damit bleiben Warenkörbe, Bestellpositionen, Preise und Bild-Verknüpfungen gültig.
2. Für die übrigen Größen legt der Sync neue Varianten an, mit **denselben Preisen** wie die vorhandene Variante und **denselben
   Bild-Verknüpfungen** (`batchVariantImagesWorkflow`, sonst zeigt die Galerie bei neuen Größen keine Farbfotos).
3. Gibt es zu einer Kombi keine vorhandene Variante (neue Farbe), wird sie neu angelegt; Preis aus `Artikel.I_VKbrutto`
   (einziger TriCon-Preis), Bilder: keine (Galerie zeigt dann die allgemeinen Fotos oder den Platzhalter).
4. Vorhandene Varianten, für die TriCon keine Kombi liefert, werden **nicht gelöscht**; sie bekommen keine Größe und sind damit im
   Shop nicht mehr wählbar (siehe unten). `link-products` setzt ihren Bestand an TriBike-Standorten ohnehin auf 0 verfügbar.
   Das meldet der Sync als "verwaiste Varianten".

Reihenfolge in Medusa (Validierung, A1): erst die Option `Größe` mit allen Werten am Produkt anlegen (ohne `variants` im Aufruf),
dann vorhandene Varianten per `updateProductVariantsWorkflow` um `Größe` ergänzen, dann neue per `createProductVariantsWorkflow`.
Der Entwickler prüft vorher in einer Wegwerf-DB oder an einem Entwurfsprodukt, dass Medusa 2.21 eine Option an einem Produkt mit
bestehenden Varianten ohne Wert zulässt (DB erlaubt es; die Prüfung läuft nur, wenn `variants` mitgeschickt werden). Lässt es das
nicht zu: alles in einem `updateProductsWorkflow` mit allen Optionen und allen Varianten (inkl. IDs der vorhandenen) senden.
Für vorhandene Varianten, die von `manage_inventory=false` auf `true` wechseln, legt `updateProductVariantsWorkflow` keinen
Inventar-Artikel an: der Sync erzeugt ihn (`createInventoryItemsWorkflow` + Link Variante <-> Inventar-Artikel).

**Folgen und Rückweg:**
- Warenkörbe: Positionen der vorhandenen Varianten zeigen danach die erste Größe. Nur Test-Warenkörbe (Entwicklung und
  Testserver); im Ergebnis des Syncs wird die Zahl betroffener offener Warenkörbe gemeldet.
- Bestellungen: Positionen speichern Titel/SKU als Kopie (`order_line_item`), alte Bestellungen bleiben unverändert lesbar. Ein
  erneuter Upload einer alten Testbestellung nach TriCon schickte die Kombi der ersten Größe (nur Testdaten).
- TriCon-Verknüpfungen: entstehen neu über `link-products` (SKU), die 62 alten Zeilen der Entwürfe werden beim nächsten Lauf als
  veraltet gelöscht und deren Lagerstände auf 0 gesetzt (bestehendes Verhalten, `steps/link-products.ts:150-210`).
- Probelauf: Der Sync läuft standardmäßig als **Probelauf** (`dry_run`, keine Schreibzugriffe) und gibt je Produkt den geplanten
  Stand zurück (neue Option, umgehängte und neue Varianten, verwaiste Varianten, betroffene Warenkörbe, Preisabweichungen
  `I_VKbrutto` gegen Shop-Preis).
- Sicherung vor dem ersten echten Lauf: `docker exec bike-one-shop-postgres-1 pg_dump -U medusa -Fc medusa >
  ~/bikeone-dev-vor-groessen.dump` (außerhalb des Repos). Zurück nur nach Rückfrage beim Inhaber (`pg_restore --clean` ist
  zerstörend). Der Sync ist idempotent: ein zweiter Lauf ändert nichts.

### A3. Wo Geometrie, Ausstattung, Beschreibung liegen

Kein eigenes Modul: alles in nativen Feldern und Produkt-Metadaten (die Store API liefert sie schon, `lib/data/products.ts:80`;
Größe der Daten: wenige KB je Produkt). Zwei getrennte Schlüssel, damit sich TriCon-Sync und Herstellerdaten-Import nie
gegenseitig überschreiben.

**Vom TriCon-Sync geschrieben** (Schritt 5):

| Ziel in Medusa | Quelle | Regel |
| --- | --- | --- |
| `product.description` | `I_Beschreibung`, sonst `ArtikelBeschreibung` des ersten zugeordneten Artikels mit Text | nur wenn nicht leer (leer löscht nie); HTML-Tags entfernt, Absätze als Leerzeilen; Abweichungen zwischen den Artikeln eines Produkts im Ergebnis melden |
| `variant.weight` (Gramm) | `Artikel.Gewicht` des Artikels der Variante | Annahme kg -> x 1000, gerundet; 0/leer schreibt nichts |
| `product.metadata.tridata` | `Hersteller`, `Modelljahr`, `Kurzbeschreibung` | `{ "hersteller": "Cervélo", "modelljahr": "2026", "kurzbeschreibung": "..." }`, nur nicht leere Felder |

**Vom Herstellerdaten-Import geschrieben** (Schritt 6, weil TriCon keine Geometrie und keine gegliederte Ausstattung hat;
Quelle ist offene Frage 3): `product.metadata.details`, Form:

```json
{
  "details": {
    "schema": 1,
    "source": {
      "label": "Herstellerangaben Cervélo, Modelljahr 2026",
      "url": "https://www.cervelo.com/...",
      "retrieved": "2026-12-01",
      "example": false
    },
    "geometry": {
      "rider_height_cm": { "48": "155-165", "51": "163-172", "54": "170-178" },
      "rows": [
        { "label": "Stack", "unit": "mm", "values": { "48": 503, "51": 524, "54": 545 } },
        { "label": "Reach", "unit": "mm", "values": { "48": 373, "51": 380, "54": 386 } },
        { "label": "Lenkwinkel", "unit": "°", "values": { "48": 71, "51": 72.5, "54": 73 } }
      ]
    },
    "specs": [
      { "group": "Rahmen", "items": [ { "label": "Rahmen", "value": "S5 Carbon" }, { "label": "Gabel", "value": "..." } ] },
      { "group": "Antrieb", "items": [
        { "label": "Schaltwerk", "value": "SRAM Force AXS", "when": { "Schaltung": "SRAM Force" } },
        { "label": "Kurbel", "value": "SRAM Force", "by_size": { "48": "165 mm", "51": "170 mm", "54": "172,5 mm" } }
      ] }
    ]
  }
}
```

- Größen-Schlüssel = Werte der Option `Größe`. Zeilen und Gruppen in der Reihenfolge der Datei (die Datei bestimmt Bezeichnungen,
  damit Herstellerbegriffe stimmen; empfohlene Gruppen wie Canyon: Rahmen, Antrieb, Bremsen, Räder, Cockpit, Sattel, Lieferumfang).
- `when`: Eintrag gilt nur bei diesen gewählten Werten (Ausstattung je Schaltung, ohne Kopien je Variante). `by_size`: Wert je
  Größe (Kurbellänge, Vorbau, Lenkerbreite).
- Dateien: `backend/apps/backend/src/scripts/data/bike-details/<handle>.json` (neben `woo-colour-swatches.json`), eingespielt mit
  `npx medusa exec ./src/scripts/import-bike-details.ts` (Probelauf standardmäßig, `-- --apply` schreibt). Prüfung mit
  `zod` aus `@medusajs/framework/zod` (kein neues Paket): Größen-Schlüssel müssen zu den Größen des Produkts passen, Zahlen
  endlich, `source.label` und `source.retrieved` Pflicht. Dateien mit `"example": true` spielt das Skript nur mit
  `--allow-example` ein (Entwicklung), nie stillschweigend.
- Wenn TriBike später doch Inhalte liefert (z. B. vereinbartes Format in `I_Beschreibung2`), füllt der Sync dieselbe Form; die
  Produktseite ändert sich nicht.

**Mock-Änderungen, damit alles ohne Zugangsdaten entwickelt werden kann** (Schritt 2): Seed aus den 44 veröffentlichten Produkten
neu erzeugen; je Produkt und Wert der Shop-Achsen ein Artikel (`ArtikelName` = Titel + Schaltung), Kombis = Farbe x Größe mit
einer festen Größenreihe je Marke (nur im Mock, im Seed als `note` "Testgrößen, keine Herstellerdaten" vermerkt), `Groesse`-GUID
und `DownloadGroesse` mit `Positionsnummer`; Artikel mit `Gewicht`, `Modelljahr`, `Hersteller` und `I_Beschreibung`
"[TriCon-Mock] Beschreibung für <Titel>" (deutlich als Mock erkennbar). Keine Geometriefelder im Mock: die Referenz hat keine.

### A4. Produktseite

Bezug: Guide (`design-system/docs/guidelines.md`) Abschnitt 6 Button, 10 Barrierefreiheit (44 px, Fokusring), 12a (Preis einmal
unter dem Titel, Kaufbutton ohne Preis, PAngV-Hinweis direkt am Preis, eine Startkante). Keine neuen Token.

**Reihenfolge der Optionen:** feste Titel-Reihenfolge `Schaltung`, `Farbe`, `Upgrade Laufräder`, `Größe` (wie `OPTION_ORDER` im
Import), andere danach; Größe steht damit direkt über dem Kaufbutton. Werte nach `rank`. Helfer `isSizeOption(title)` neben
`isColorOption` (`product-actions/option-title.ts`).

**Größenwahl:** das vorhandene `OptionSelect` (Knöpfe in umbrechender Reihe, `min-h-11`, `aria-pressed`, zweite Zeile).
Überschrift wie die anderen Optionen ("GRÖSSE"). Zweite Zeile je Knopf nur, wenn nötig: Aufpreis (gibt es schon) oder
"ausverkauft" (Variante mit den übrigen Auswahlen hat `manage_inventory` und `inventory_quantity` 0) oder "nicht verfügbar"
(diese Kombination gibt es nicht). Solche Knöpfe bleiben wählbar (Geometrie der Größe ansehen), Text durchgestrichen nicht nötig.
Unter der Reihe, sobald eine Größe gewählt ist und Daten da sind: "Passt bei etwa 170-178 cm Körpergröße" plus Link
"Geometrie ansehen" (`#geometrie`). Kein Größenberater (offene Frage 6).

**Zustand "Größe wählen":**
- Beim Öffnen sind alle Optionen außer `Größe` vorgewählt (wie heute), die Größe nicht; Ausnahme: nur eine Größe vorhanden, oder
  `?v_id=` nennt eine Variante.
- Preis: aus den Varianten, die zur aktuellen Teilauswahl passen. Alle gleich teuer: Preis ohne "ab"; sonst "ab" + kleinster.
  (Heute: "ab" + günstigste Variante des ganzen Produkts, das wäre bei gewählter teurer Schaltung irreführend.)
- Kaufbutton: Beschriftung "Größe wählen", **aktiv**; Klick setzt den Fokus auf den ersten Größenknopf und zeigt darunter
  "Bitte wähle eine Größe." (`role="status"`, Farbe `--accent-strong` plus Symbol, Guide 13 Punkt 5). Nach der Wahl verschwindet
  der Hinweis. Weitere Zustände wie heute: "In den Warenkorb", "Ausverkauft", "Wird hinzugefügt …"; neu "Nicht verfügbar" für eine
  Kombination ohne Variante (heute fälschlich "Ausverkauft").
- Aufpreise: `optionSurcharges` behandelt nicht gewählte Optionen als "beliebig" (kleinster Preis der passenden Varianten), damit
  "+ 1.000 €" bei der Schaltung auch ohne gewählte Größe stehen bleibt. Self-Check erweitern.
- Mobile Leiste: linker Knopf "Größe wählen" öffnet den Dialog (wie heute), rechter Kaufbutton öffnet in diesem Zustand ebenfalls
  den Dialog statt deaktiviert zu sein.

**Gewicht und Material beim Preis:** unter dem PAngV-Hinweis eine Zeile in `text-bo-2 text-bo-ink-muted`:
"Carbon · ca. 7,4 kg" (Material aus `product.material`, Gewicht der gewählten Variante, sonst kleinstes Variantengewicht mit
"ab ca."). Nur was existiert. Der PAngV-Hinweis bleibt direkt am Preis.

**Abschnitte unter dem Kaufbereich** (eine Startkante, `px-4 md:px-6` wie heute), mit Anker-Navigation (Links, kein Tab-Widget,
nur für vorhandene Abschnitte): Beschreibung · Ausstattung · Geometrie · Herstellerinformationen · Versand & Rückgabe.
Offene Abschnitte, keine Akkordeons (offene Frage 7).
- **Beschreibung** (`id="beschreibung"`): wie heute, Klartext mit `whitespace-pre-line`, nie `dangerouslySetInnerHTML`.
- **Ausstattung** (`id="ausstattung"`, ersetzt "Technische Daten"): oben die Übersicht (Marke, Modelljahr, Material, Gewicht,
  Größen aus der Option `Größe` statt `Frame Size`), darunter je Gruppe ein `h3` und eine Tabelle im Stil der heutigen
  (`bikeone-spec-table`: `th` 42 %, Großbuchstaben, `border-bo-line`). Einträge mit `when` nur bei passender Auswahl; `by_size`
  zeigt den Wert der gewählten Größe, ohne Größe alle Werte "48: 165 mm · 51: 170 mm …". Darunter die Quelle in `text-bo-1`
  ("Herstellerangaben Cervélo, Stand 01.12.2026"; bei `example`: "Beispieldaten (Entwicklung)"). Client-Komponente, weil sie die
  Auswahl liest.
- **Geometrie** (`id="geometrie"`, volle Breite): `<table>` mit `caption` (sr-only "Geometrie in mm und Grad"), Kopfzeile
  "Größe" + eine Spalte je Größe, erste Zeile "Körpergröße (cm)" falls vorhanden, dann die Zeilen der Datei mit Einheit im
  Zeilenkopf ("Stack (mm)"). Erste Spalte `sticky left-0` mit Hintergrund `bg-bo-bg`, Container `overflow-x-auto`, auf dem
  Telefon horizontal scrollbar; der Scroll-Container ist fokussierbar (`tabIndex=0`, `role="region"`, `aria-label`), Fokusring
  nach Guide. Zahlen `tabular-nums`, de-DE (`72,5`). Spalte der gewählten Größe hervorgehoben wie ein gewählter Optionsknopf
  (`color-mix(... --bo-accent 10% ...)`, Kopfzelle fett, sr-only "(gewählt)"). Keine Seite scrollt bei 320 px horizontal (nur
  die Tabelle).
- **Herstellerinformationen**: unverändert (GPSR), daneben/unter Ausstattung wie heute.
- Ohne Daten erscheint ein Abschnitt nicht (kein "–", nichts erfunden).

### A5. Nicht im Umfang

Lieferdatum je Größe (TriCon hat nur `Bestellt`, kein Datum); Größenberater; Geometrie-Zeichnung mit Buchstaben a-l; Bilder aus
`DownloadArtikelbild`; Preis-Sync aus `I_VKbrutto` für vorhandene Varianten (nur Abweichungsbericht); UVP-Anzeige (PAngV/UWG);
automatisches Anlegen neuer Produkte aus nicht zugeordneten TriCon-Artikeln; regelmäßiger Job für den Katalog-Sync (bleibt ein
Admin-Knopf); Varianten ohne TriCon-Verknüpfung, die weiter `manage_inventory=false` haben (bekannte Überverkaufslücke, TODO.md).

---

## Teil B: Galerie wechselt bei der Schaltung nicht (cervelo-s5)

### B1. Ursache (Daten und Code)

Store API `cervelo-s5` (`fields=*images,*variants.images,*variants.options`):
- 12 Bilder. 11 tragen `metadata.option_title = "Farbe"` (nur Farbe, nie Schaltung), 1 Bild (rank 0, Datei `0M0S5GFX2C`) ist
  unmarkiert.
- 12 Varianten, **jede mit genau einem verknüpften Bild, und die Verknüpfungen stimmen** (Dateinamen kodieren Schaltung und Farbe:
  `GFS` Frameset, `GFX` Force, `GUI` Ultegra Di2, `GRX` Red, `GDI` Dura-Ace Di2, `GR1` Red AXS 1; `1` Five Black, `2` Reef Blue).
  Beispiel: `SRAM Force / Reef Blue` -> `0M0S5GFX2C`, `Shimano Dura Ace Di2 / Five Black` -> `0M0S5GDI1C`.

Code `components/bikeone-gallery/index.tsx:33-45`: die Galerie filtert nur nach `image.metadata.option_title/option_value`
gegen die aktuelle Auswahl und hängt alle unmarkierten Bilder an. `variant.images` (geladen in `lib/data/products.ts:80`) wird
nie gelesen. Folgen:
1. Schaltung wechseln ändert die Bildmenge nie: bei "Five Black" erscheinen immer alle 6 schwarzen Fotos aller Schaltungen.
2. Das unmarkierte Bild gilt als "allgemein" und erscheint bei jeder Auswahl, ist aber das Foto von Force/Reef Blue, also auch
   bei Five Black ein blaues Rad.

Ausmaß im Katalog: bei 15 von 44 Produkten haben Varianten gleicher Farbe verschiedene Fotos (Fehler 1); bei 33 von 44 ist das
unmarkierte Hauptbild nur einem Teil der Varianten zugeordnet (Fehler 2). Bei 11 Produkten hängt das unmarkierte Bild an allen
Varianten: Medusa liefert Bilder ohne Varianten-Verknüpfung bei jeder Variante mit (z. B. `wilier-adlar`: Bild `...KZ4E32` hat
0 Zeilen in `product_variant_product_image`, steht in der Store API aber unter allen Varianten), das sind echte allgemeine Fotos.
Bei `cervelo-s5` hat jedes der 12 Bilder genau eine Verknüpfungszeile.

### B2. Fix (klein, nur Storefront)

1. `product-options-context`: im Kontext zusätzlich `matchingVariants` (Varianten, deren Werte zu allen **gewählten** Optionen
   passen) und `selectedVariant` (genau passende) bereitstellen, je ein `useMemo`. Wird in Teil A wiederverwendet (Preis,
   Verfügbarkeit, Geometrie-Hervorhebung).
2. Neue reine Funktion `src/lib/util/gallery-images.ts`: Bilder = Vereinigung von `images` aller `matchingVariants`, in der
   Reihenfolge von `product.images` (rank); Bilder, die an weniger Varianten hängen, zuerst (variantenspezifisch vor allgemein).
   Leer, weil keine Variante passt oder keine Bilder verknüpft sind: das bisherige Verhalten (Farb-Markierung + unmarkierte) als
   Rückfall; sonst Platzhalter wie heute.
3. `bikeone-gallery` nutzt die Funktion statt Zeilen 33-45; Kommentar oben anpassen. `imageKey`-Reset bleibt.
4. Self-Check `scripts/check-gallery-images.mjs` wie `check-option-surcharges.mjs`: cervelo-s5-Fall (Schaltung wechselt Bild),
   Adlar-Fall (allgemeines Bild hinten), Teilauswahl ohne Größe (Vereinigung), kein Treffer (Rückfall).

Ergebnis cervelo-s5: Force/Five Black zeigt nur `GFX1C`, Dura-Ace/Reef Blue nur `GDI2C`; das blaue Hauptbild erscheint nur bei
Force/Reef Blue. Kein Backend, keine Daten geändert.

---

## Schritte (je ein Entwicklerdurchgang, in dieser Reihenfolge)

Prüfungen Storefront (`backend/apps/storefront`): `npm run design`, `npx tsc --noEmit`, `npx next lint`, Self-Checks
(`node scripts/check-*.mjs`). Backend (`backend/apps/backend`): `npx tsc --noEmit`, `npm run lint`, `npm run test:unit`
(vorhanden: `src/lib/tridata/__tests__/soap.unit.spec.ts`, `src/workflows/tridata/__tests__/*.unit.spec.ts`). Mock
(`backend/apps/tricon-mock`): `npm test`, `npm run lint`. Screenshots der Produktseite bei 1440 und 390 px, hell und dunkel.
Dev-Server nicht neu starten, kein `make down/reset-db/clean`.

1. **Galerie-Fix (Teil B).** Dateien: `product-options-context/index.tsx`, `bikeone-gallery/index.tsx`,
   `lib/util/gallery-images.ts`, `scripts/check-gallery-images.mjs`. Prüfen: Storefront-Checks; Screenshots
   `/de/products/cervelo-s5` mit zwei Schaltungen je Farbe und `/de/products/wilier-adlar`. Kein Reviewer nötig (keine Daten,
   keine Preise). Unabhängig von allem anderen, kann sofort.
2. **Mock: Ausstattungen als Artikel, Größen, Texte.** `export-tricon-mock-seed.ts` (nur veröffentlichte Produkte, Optionswerte
   mit Titel), `tricon-mock/src/seed-data.ts` (Artikel je Produkt x Shop-Achsen-Werte, Kombis Farbe x Testgröße, `Gewicht`,
   `Modelljahr`, `Hersteller`, `I_Beschreibung` mit "[TriCon-Mock]"), `soap.ts` + `wsdl.ts` (`DownloadGroesse`), Reset mit
   Option "Bestellungen behalten", damit Status-Abfragen alter Testbestellungen nicht ins Leere laufen. Vertrag
   `tricon-mock-contract.md` anpassen ("Catalog model": mehrere Artikel je Produkt, `DownloadGroesse`; als Annahme markiert).
   Seed neu erzeugen, Mock per UI/`/api/reset` neu laden. Prüfen: Mock-Tests/Lint, `curl` auf `DownloadGrFaKombi` und
   `DownloadGroesse`. Kein Reviewer (nur Testdaten), außer der Reset-Endpunkt ändert seine Absicherung.
3. **Client: neue Felder.** `lib/tridata/types.ts` + `client.ts`: `downloadGroesse()`, Kombi `Groesse`/`Farbe`, Artikel
   `ArtikelBeschreibung`, `Kurzbeschreibung`, `I_Beschreibung`, `Gewicht`, `Hersteller`, `Modelljahr`. Unit-Test der Abbildung
   neben `soap.unit.spec.ts`. Prüfen: Backend-Checks.
4. **Katalog-Sync Größen (A2).** Neuer Workflow `workflows/tridata/sync-catalog.ts` mit Schritt `steps/sync-variants.ts`
   (Probelauf-Eingabe), danach der bestehende `linkTridataProductsWorkflow`. Reine Planungsfunktion
   `helpers/plan-variants.ts` (Eingabe: Produkt mit Optionen/Varianten, zugeordnete Artikel, Kombis, Größen; Ausgabe: Option
   anlegen, Varianten umhängen/anlegen, verwaiste, Konflikte) mit Unit-Tests (erste Größe übernimmt vorhandene Variante, zweiter
   Lauf ändert nichts, Artikel doppelt zugeordnet, neue Farbe ohne Vorgänger, Kombi ohne Größe). Admin-Route
   `POST /admin/tridata/sync-catalog` (`{ "dry_run": true }` Standard) nach dem Muster von `link-products` (`runExclusive`,
   Eintrag in `api/middlewares.ts`). Entwicklungs-Skript `scripts/assign-tridata-artikel-from-mock.ts`: liest
   `GET :3001/api/items` (Feld `source`), schreibt `metadata.tridata_artikel`; verweigert, wenn `TRIDATA_ENDPOINT_URL` nicht auf
   localhost zeigt. Ablauf: Sicherung (A2), Probelauf ansehen, dann echter Lauf, dann Bestandsabgleich. Prüfen: Backend-Checks;
   Store API zeigt Option `Größe` mit Rang, jede Variante hat SKU, `manage_inventory=true`, Bilder an neuen Größen;
   `link-products` verknüpft alle; Warenkorb mit einer neuen Größe anlegen. **Reviewer: ja** (Preise und Kaufbarkeit für Kunden,
   neue Admin-Route).
5. **Katalog-Sync Texte und Gewicht (A3, erste Tabelle).** Schritt `steps/sync-product-details.ts` im selben Workflow, gleicher
   Probelauf. HTML-Entfernung in einer kleinen Funktion mit Unit-Test (auch `<script>`, Entities). Prüfen: Backend-Checks;
   Store API `description`, `variants.weight`, `metadata.tridata`. **Reviewer: ja** (Kundensichtbare Katalogdaten,
   Fremd-Inhalte aus dem ERP).
6. **Herstellerdaten-Import (A3, `details`).** `lib/bike-details/schema.ts` (zod), `scripts/import-bike-details.ts`, eine
   Beispieldatei `scripts/data/bike-details/cervelo-s5.json` mit `"example": true` (Werte erkennbar als Beispiel; keine
   erfundenen "Herstellerangaben"). Unit-Test des Schemas (falscher Größen-Schlüssel, fehlende Quelle). Kann parallel zu 2-5
   laufen, die Größen-Prüfung braucht aber Schritt 4 für echte Größen. **Reviewer: ja** (Kundensichtbare Daten, Quellenangabe).
7. **Produktseite: Größenwahl und Zustände (A4).** `option-title.ts` (`isSizeOption`, Reihenfolge), `product-actions/index.tsx`
   (kein Vorwählen der Größe über den Kontext, Preis aus Teilauswahl, CTA-Verhalten und Hinweis, "Nicht verfügbar"),
   `option-select.tsx` (ausverkauft/nicht verfügbar als zweite Zeile, Werte nach `rank`), `mobile-actions.tsx`,
   `option-surcharges.ts` + Self-Check (nicht gewählt = beliebig), `product-options-context` (Größe nicht vorwählen),
   `bikeone-spec-table` (`Größe` statt `Frame Size`), Zeile Material/Gewicht unter dem Preis. JSON-LD (`product-json-ld.ts`)
   prüfen: Angebote je Variante werden mehr, Inhalt bleibt richtig. Prüfen: Storefront-Checks; Screenshots `cervelo-s5` und
   `wilier-adlar` in den Zuständen "ohne Größe", "Größe gewählt", "ausverkauft", mobile Leiste und Dialog, Tastatur-Fokus nach
   Klick auf "Größe wählen". **Reviewer: ja** (Preisanzeige "ab", Kaufablauf).
8. **Produktseite: Ausstattung, Geometrie, Beschreibung, Anker (A4).** Neue Komponenten `bikeone-geometry-table`,
   `bikeone-spec-groups` (oder `bikeone-spec-table` erweitern), `templates/index.tsx` (Abschnitte, Anker-Navigation, `id`s,
   `scroll-mt`). Typprüfung der Metadaten im Storefront ohne neues Paket (kleiner Type-Guard; bei ungültigen Daten Abschnitt
   weglassen). Prüfen: Storefront-Checks; Screenshots 1440/390 hell/dunkel, Tabelle auf 390 horizontal gescrollt mit fester
   erster Spalte, gewählte Größe hervorgehoben, 320 px ohne Seiten-Scroll. **Reviewer: ja** (Kundensichtbare Katalogdaten und
   Quellenzeile).
9. **Dokumentation und Aufräumen.** `PLAN.md` (Task 14 Katalog-Sync, Task 9 Produktseite) und `TODO.md` (Geometrie-Quelle,
   Zuordnung je Modell, Fragen an TriData); Vertrag; Guide 12a: Zeilen "Größenwahl" und "Geometrietabelle"; dauerhafte
   Entscheidungen nach `planning/3-Architecture_Tech_Stack/decisions.md`; Ordner `.working-files/pdp-sizes-geometry/` und
   `.working-files/tridata-variant-sync/` löschen. Vor dem Push: `legal-security-reviewer` über alle Commits (Geheimnis-Scan).

Keine Umgebungsvariable und keine neue Abhängigkeit geplant. Falls doch (z. B. Job-Zeitplan für den Katalog-Sync): vorher
zurückmelden, Reviewer.

---

## Offene Fragen an den Inhaber (mit Standard, damit es losgehen kann)

| # | Frage | Standard bis zur Antwort |
| --- | --- | --- |
| 1 | Ist in TriBike jede Ausstattung (Schaltung) ein eigener Artikel mit Kombis Farbe x Größe? (Kombis haben keinen Preis, also nötig für Preise je Schaltung.) Auch an TriData: ist das Größen-Farben-Modul aktiv? | Ja, so gebaut; Mock bildet es so ab |
| 2 | Wer ordnet einmal je Modell die TriBike-Artikel dem Shop-Produkt und der Schaltung zu (`metadata.tridata_artikel`)? | BikeOne im Admin, sobald echte Daten da sind; in der Entwicklung das Skript aus dem Mock |
| 3 | Geometrie und gegliederte Ausstattung liefert TriCon nicht. Quelle? (a) Herstellerdaten als Datei je Modell importiert, (b) BikeOne pflegt ein vereinbartes Format in `I_Beschreibung1..3` in TriBike, (c) Fremd-Datenbank (Lizenz). Auch an TriData: gibt es Artikelmerkmale, die TriCon nicht exportiert? | (a), gleiche Datenform, später durch (b) ersetzbar; Entwickler sammelt je Modell von der Herstellerseite mit Quelle, der Inhaber prüft Stichproben, bevor es live geht |
| 4 | Überschreibt eine TriBike-Beschreibung einen Text, der im Shop gepflegt wurde? | Ja, wenn TriBike nicht leer ist; leer löscht nie |
| 5 | Ausverkaufte Größen zeigen oder ausblenden? | Zeigen, "ausverkauft", wählbar, Kaufbutton gesperrt |
| 6 | Größenberater wie Canyon? | Nein; Körpergröße je Größe, wo Daten da sind, und Hinweis auf Bikefitting vor Ort |
| 7 | Akkordeons oder offene Abschnitte? | Offene Abschnitte mit Anker-Navigation (kein neues Rezept nötig) |
| 8 | Preise aus TriCon (`I_VKbrutto`) für vorhandene Varianten übernehmen? | Nein in diesem Plan; Abweichungen im Probelauf melden; neue Größen erben den Preis der vorhandenen Variante |
| 9 | Vorhandene Variante wird zur ersten Größe (kleinste Positionsnummer)? | Ja (erhält IDs, Warenkörbe, Bilder) |
| 10 | Einheit von `Artikel.Gewicht` | kg, im Shop als Gramm gespeichert, angezeigt "ca. X kg" |
| 11 | Farbnamen aus TriBike weichen von den Shop-Namen ab (Farbkreise, Bild-Markierung hängen am Namen) | TriBike-Name gilt; Bilder bleiben über die Varianten-Verknüpfung richtig; abweichende Namen meldet der Probelauf |

Risiken: echte Größen- und Farbnamen, Textformate und die Artikel-Struktur sind bis zu den Zugangsdaten unbekannt; der Plan hält
alles TriCon-Abhängige in `sync-variants`/`sync-product-details` und in einer Datenform, die die Produktseite nicht kennt.

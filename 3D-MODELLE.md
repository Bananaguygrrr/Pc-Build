# 3D-Modelle: Quelle, Lizenz und Status

Stand 1. Januar 2027. Der Builder zeigt für jedes Katalogteil ein eigenes Modell: Aussenmasse aus den Teiledaten (`src/data/seed/parts.ts`), Form und Einbauplätze vereinfacht. Fremde Modelldateien sind keine eingebaut, darum braucht die Website dafür auch keine Namensnennung (die Teiledaten aus BuildCores OpenDB nennt sie, siehe unten).

## Übernommene Teile

Rund 19 600 Teile stammen aus BuildCores OpenDB (Stand 5. Oktober 2026, ODC-By 1.0, `data/opendb/`). Sie haben keine Einträge in dieser Liste: Alle sind **parametrisch** aus demselben eigenen Code gebaut, ohne fremde Dateien. Ihre Masse sind ungeprüft, und fehlende Masse folgen der üblichen Bauform (Mainboard und Netzteil nach Format, Grafikkarte nach Steckplätzen, Kühler unter 125 mm als flacher Kühler).

Gehäuse, die das Modell nicht massstäblich darstellen kann (rund 70 bis 160 von 1227, je nach Bestückung), zeigt das Bild nicht, sondern die Teile offen mit einem Hinweis. Ebenso sagt es, wenn Aussenmasse, Lüfter- oder Radiatorplätze nicht erfasst sind oder der Einbau hochkant offen ist.

## Status

- **eingebaut**: Eine fremde Datei steckt im Builder.
- **parametrisch**: eigenes Modell aus den Teiledaten.
- **nur Link**: Es gibt ein Modell dieses Teils oder seiner Serie, eingebaut ist es nicht.
- **nicht gefunden**: keines, das dieses Teil zeigt.

41 Katalogteile:

| Status | Teile |
|---|---|
| eingebaut | 0 |
| parametrisch | 41 |
| davon mit Fund «nur Link» | 16 |
| davon mit Fund «nicht gefunden» | 25 |

## Warum nichts Fremdes eingebaut ist

- **Sketchfab unter CC BY** erlaubt die Nutzung mit Namensnennung, gibt die Datei aber nur angemeldeten Konten (ohne Anmeldung: HTTP 401). Betrifft den NH-D15, die AMD-Prozessoren, die Kingston- und KLEVV-Riegel und die Samsung-SSDs.
- **Arctic und Lian Li** stellen Dateien genau dieser Teile bereit, aber ohne Lizenz.
- **3D Warehouse** verbietet, einzelne Modelle weiterzugeben oder dafür zu sammeln. Genau das täte eine Website mit einer Datei je Teil.
- **GrabCAD** erlaubt nur nicht kommerzielle Nutzung. Die Bedingungsseite selbst liess sich nicht abrufen, TraceParts und Thingiverse auch nicht.
- **Prozessoren** verdeckt im Builder der Kühler. Ein detaillierteres Modell würde man nicht sehen.
- **Ähnliche Modelle** zeigen ein anderes Teil. Das eigene Modell hat dafür die richtigen Masse.
- **Produktfotos als Textur** hat kein Modell. Dafür bräuchte jedes Foto ein Nutzungsrecht, und keines liegt vor.

## Lizenzen im Wortlaut

| Kürzel | Wortlaut und Fundstelle | Kommerziell |
|---|---|---|
| CC BY | «Author must be credited. Commercial use is allowed.» (Creative Commons Attribution 4.0, Feld `license` der Sketchfab-API) | ja, mit Namensnennung |
| 3DW | «General Model License Agreement»: verboten ist «make or distribute any individual Model on a standalone basis» ([Bedingungen](https://3dwarehouse.sketchup.com/tos/)) | unklar, darum nur Link |
| ohne Lizenz | keine Angabe zur Datei, nur der Urheberrechtsvermerk des Herstellers | nein ohne Erlaubnis |

Masse in mm als Länge × Breite × Höhe, «?» heisst unbekannt. «Masse aus»: «ungeprüft» heisst, keine lesbare Herstellerquelle nennt das Mass. Die 40 × 40 mm der AM5-Prozessoren nennt AMD in einer Mitteilung, nicht auf den Produktseiten. Bei Grafikkarten ist die Breite die Dicke, bei RAM die Dicke eines Riegels, bei Wasserkühlungen gelten die Masse für den Radiator. Herstellerlogos in den fremden Modellen sind nicht geprüft. Bei Sketchfab ist «GLB» die Grösse der GLB-Datei laut Suchschnittstelle; dort gibt es die Dateien als glTF und GLB.

## Teile

### Gehäuse

| Teil | Status | Masse (mm) | Masse aus | Modell dieses Teils | Ähnlich, nicht eingebaut |
|---|---|---|---|---|---|
| Fractal Design North Charcoal Black Mesh | parametrisch · nur Link | 447 × 215 × 469 | [Hersteller](https://www.fractal-design.com/products/cases/north-series/north/north-charcoal-black/) | [3D Warehouse, vereinfacht](https://3dwarehouse.sketchup.com/warehouse/v1.0/entities/e8c899a9-fdd2-4260-8884-838b602bc922) · SKP/GLB · 1’472 Polygone, 0.8 MB · 3DW | – |
| NZXT H5 Flow Schwarz | parametrisch · nicht gefunden | 430 × 225 × 465 | [Hersteller](https://support.nzxt.com/hc/en-us/articles/40225168535451-H5-Flow-2024-Specs) | keines: Sketchfab und 3D Warehouse ohne Treffer; NZXT bietet nur das Handbuch | [Vorgänger H510 Flow](https://sketchfab.com/3d-models/pc-nzxt-510-flow-5ae59f7ee9974e8fac422dbfeb0319fa) · 4’560 Polygone · GLB 1.8 MB · CC BY |
| Lian Li O11 Dynamic EVO RGB Schwarz | parametrisch · nur Link | 478 × 290 × 471 | [Hersteller](https://lian-li.com/product/o11d-evo-rgb/) | [STEP von Lian Li](https://lian-li.com/product/o11d-evo-rgb/) · STEP · Grösse nicht genannt · ohne Lizenz | [ganzer PC mit O11 Dynamic EVO](https://sketchfab.com/3d-models/gaming-computer-7cf383ddfe9047f89435b4fc2a6e1053) · 3.6 Mio. Polygone · GLB 803.6 MB · CC BY |
| be quiet! Pure Base 501 Airflow Schwarz | parametrisch · nicht gefunden | 450 × 231 × 463 | [Hersteller](https://www.bequiet.com/en-row/products/pure-base-501-airflow-black) | keines: Sketchfab und 3D Warehouse ohne Treffer; kein CAD von be quiet! | – |
| be quiet! Light Base 500 Black | parametrisch · nicht gefunden | 432 × 305 × 436 | [Hersteller](https://www.bequiet.com/en-row/products/light-base-500-black) | keines: im 3D Warehouse nur das grössere Light Base 900 FX; kein CAD von be quiet! | – |

### Mainboards

| Teil | Status | Masse (mm) | Masse aus | Modell dieses Teils | Ähnlich, nicht eingebaut |
|---|---|---|---|---|---|
| ASUS TUF Gaming B850-Plus WiFi | parametrisch · nicht gefunden | 305 × 244 × ? | [Hersteller](https://www.asus.com/motherboards-components/motherboards/tuf-gaming/tuf-gaming-b850-plus-wifi/techspec/) | keines: Sketchfab, Printables und 3D Warehouse ohne Treffer; ASUS führt nur Handbücher | [Sapphire Pure B850A](https://sketchfab.com/3d-models/sapphire-pure-b850a-wifi-7-atx-motherboard-728756801088450dae3322e9ae2ab67c) («AI-assisted») · 710’022 Polygone · GLB 39.1 MB · CC BY |
| MSI MAG B850 Tomahawk Max WiFi | parametrisch · nicht gefunden | 305 × 244 × ? | ungeprüft | keines: Sketchfab, Printables und 3D Warehouse ohne Treffer; msi.com lehnt Abrufe ab, die PDF enthalten kein CAD | [MSI B450 Tomahawk Max, AM4](https://sketchfab.com/3d-models/msi-b450-tomahawk-max-8ea715471e344599a07bbdbbc77dfbdd) · 18’856 Polygone · GLB 10.3 MB · CC BY |
| Gigabyte B650 Eagle AX | parametrisch · nicht gefunden | 305 × 244 × ? | ungeprüft | keines: Sketchfab, Printables und 3D Warehouse ohne Treffer; die Herstellerseite lehnt Abrufe ab | [B650 Gaming X AX V2](https://sketchfab.com/3d-models/gigabyte-b650-gaming-x-ax-v2-atx-am5-motherboard-738bdf8186ea494ca2314a3f7813ab76) («WIP») · 230’022 Polygone · GLB 10.0 MB · CC BY |
| ASUS Prime B650-Plus WiFi | parametrisch · nicht gefunden | 305 × 244 × ? | [Hersteller](https://www.asus.com/motherboards-components/motherboards/prime/prime-b650-plus-wifi/techspec/) | keines: Sketchfab, Printables und 3D Warehouse ohne Treffer; ASUS führt nur Handbücher | [ASUS X570 Prime-P, AM4](https://sketchfab.com/3d-models/x570-prime-motherboard-hq-pbr-25b3659935774b1e9d73d8954be065d8) · 34’975 Polygone · GLB 10.2 MB · CC BY |
| Gigabyte B850 AORUS ELITE WIFI7 | parametrisch · nicht gefunden | 305 × 244 × ? | ungeprüft | keines: Sketchfab, Printables und 3D Warehouse ohne Treffer; die Herstellerseite lehnt Abrufe ab | [B550 Aorus Elite V2, AM4](https://sketchfab.com/3d-models/b550-aorus-elite-v2-model-59f6b9b39f5d401b8beee8ff0c28e88e) · 36’034 Polygone · GLB 4.4 MB · CC BY |

### Prozessoren

| Teil | Status | Masse (mm) | Masse aus | Modell dieses Teils | Ähnlich, nicht eingebaut |
|---|---|---|---|---|---|
| AMD Ryzen 7 9800X3D | parametrisch · nur Link | 40 × 40 × ? | [AMD-Mitteilung](https://www.amd.com/en/newsroom/press-releases/2023-11-14-amd-expands-ryzen-embedded-processor-family-for-h.html) | [PolyDavid, Sketchfab](https://sketchfab.com/3d-models/amd-9800x3d-cpu-super-low-poly-3851621aed404adaa5b11efde67d5dc4) · 1’040 Polygone · GLB 0.2 MB · CC BY; auch als STEP auf Printables (Modell 1552202, CC BY-SA) | – |
| AMD Ryzen 7 7800X3D | parametrisch · nur Link | 40 × 40 × ? | [AMD-Mitteilung](https://www.amd.com/en/newsroom/press-releases/2023-11-14-amd-expands-ryzen-embedded-processor-family-for-h.html) | [gioguarino12, Sketchfab](https://sketchfab.com/3d-models/amd-ryzen-7-7800x3d-209c4aada00e4b1790d8d274bac98779) · 66’866 Polygone · GLB 4.2 MB · CC BY | – |
| AMD Ryzen 5 9600X | parametrisch · nur Link | 40 × 40 × ? | [AMD-Mitteilung](https://www.amd.com/en/newsroom/press-releases/2023-11-14-amd-expands-ryzen-embedded-processor-family-for-h.html) | [PolyDavid, Sketchfab](https://sketchfab.com/3d-models/amd-9600x-cpu-low-poly-b433826fb4b1432dbc18a90b89dede71) · 1’312 Polygone · GLB 1.6 MB · CC BY | – |
| Intel Core Ultra 7 265K | parametrisch · nicht gefunden | 45 × 37.5 × ? | [Hersteller](https://www.intel.com/content/www/us/en/products/sku/241063/intel-core-ultra-7-processor-265k-30m-cache-up-to-5-50-ghz/specifications.html) | keines: Sketchfab, Printables und 3D Warehouse ohne Treffer; Intel nennt keine CAD-Datei | [Core i7-14700K, LGA1700](https://sketchfab.com/3d-models/intel-core-i7-14700k-3d-model-bdb2c7ecb9c747248a6d961795bf0d2e) · 5’478 Polygone · GLB 7.5 MB · CC BY |

### CPU-Kühler und Wasserkühlungen

| Teil | Status | Masse (mm) | Masse aus | Modell dieses Teils | Ähnlich, nicht eingebaut |
|---|---|---|---|---|---|
| Noctua NH-D15 | parametrisch · nur Link | 161 × 150 × 165 | ungeprüft | [SzaBa, Sketchfab](https://sketchfab.com/3d-models/noctua-nh-d15-cpu-cooler-23e225925e174a9f929d995cd9bd22e2) · 10’676 Flächen · GLB 0.6 MB · CC BY | – |
| Arctic Liquid Freezer III Pro 360 A-RGB | parametrisch · nur Link | 398 × 120 × 38 | [Hersteller](https://www.arctic.de/media/a0/1e/82/1741775611/Spec_Sheet_Liquid_Freezer_III_Pro_360_A-RGB_EN.pdf) | [GLB von Arctic](https://www.arctic.de/en/Liquid-Freezer-III-Pro-360-A-RGB/ACFRE00184A) · GLB · 10.9 MB · ohne Lizenz | – |
| Arctic Freezer 36 | parametrisch · nicht gefunden | 104 × 126 × 159 | [Hersteller](https://www.arctic.de/media/6b/50/57/1709195123/Spec_Sheet_Freezer_36_EN.pdf) | keines: Sketchfab, Printables und 3D Warehouse ohne Treffer; Arctic zeigt nur eine 2D-Zeichnung | – |
| be quiet! Dark Rock Pro 6 | parametrisch · nicht gefunden | 147 × 140 × 169 | [Hersteller](https://www.bequiet.com/en-us/products/dark-rock-pro-6) | keines: Sketchfab, Printables und 3D Warehouse nur mit älteren Generationen oder Fremdem; kein CAD von be quiet! gefunden | [Doppelturm Jonsbo CR-3000E](https://sketchfab.com/3d-models/jonsbo-cr-3000e-dual-tower-cpu-air-cooler-e85f14fb78034417b1d208d6524e13a9) · 396’532 Flächen · GLB 11.5 MB · CC BY |
| be quiet! Silent Loop 3 360mm | parametrisch · nicht gefunden | 397 × 120 × 27 | [Hersteller](https://www.bequiet.com/en-row/products/silent-loop-3-360mm) | keines: Sketchfab, Printables und 3D Warehouse nur mit Zubehör oder Fremdem; kein CAD von be quiet! gefunden | [fremde 360er-Wasserkühlung](https://sketchfab.com/3d-models/corsair-h150i-elitie-cpu-liquid-cooler-faa8f55407404fd2870e35ab6a8f03bb) · 499’484 Flächen · GLB 19.7 MB · CC BY |

### Grafikkarten

| Teil | Status | Masse (mm) | Masse aus | Modell dieses Teils | Ähnlich, nicht eingebaut |
|---|---|---|---|---|---|
| MSI GeForce RTX 5070 Ventus 2X OC 12 GB | parametrisch · nicht gefunden | 236 × 50 × 126 | [Hersteller](https://storage-asset.msi.com/datasheet/vga/global/GeForce-RTX-5070-12G-VENTUS-2X-OC.pdf) | keines: Sketchfab, Printables und 3D Warehouse ohne diese Karte; msi.com lehnt Abrufe ab, das Datenblatt enthält kein CAD | [MSI Ventus 3X](https://sketchfab.com/3d-models/msi-geforce-rtx-5070-ventus-3x-oc-732fd2bb31404894a220904526d13c03) · 883 Flächen · GLB 1.3 MB · CC BY |
| ASUS Dual GeForce RTX 5070 OC 12 GB | parametrisch · nicht gefunden | 249 × 50.6 × 126 | [Hersteller](https://www.asus.com/motherboards-components/graphics-cards/dual/dual-rtx5070-o12g/techspec/) | keines: Sketchfab, Printables und 3D Warehouse ohne diese Karte; ASUS führt keine 3D-Dateien | [ASUS ROG RTX 5070](https://sketchfab.com/3d-models/asus-rog-rtx-5070-oc-pbr-ee72267681864b50a8996a8f4137c400) · 883 Flächen · GLB 1.5 MB · CC BY |
| MSI GeForce RTX 5070 Ti Ventus 3X OC 16 GB | parametrisch · nicht gefunden | 303 × 49 × 121 | [Hersteller](https://storage-asset.msi.com/datasheet/vga/global/GeForce-RTX-5070-Ti-16G-VENTUS-3X-OC.pdf) | keines: Sketchfab, Printables und 3D Warehouse ohne diese Karte; msi.com lehnt Abrufe ab, das Datenblatt enthält kein CAD | [MSI Ventus 3X ohne Ti](https://sketchfab.com/3d-models/msi-geforce-rtx-5070-ventus-3x-oc-732fd2bb31404894a220904526d13c03) · 883 Flächen · GLB 1.3 MB · CC BY |
| ASUS TUF Gaming Radeon RX 9070 XT OC 16 GB | parametrisch · nicht gefunden | 330 × 62.5 × 140 | [Hersteller](https://www.asus.com/motherboards-components/graphics-cards/tuf-gaming/tuf-rx9070xt-o16g-gaming/techspec/) | keines: Sketchfab, Printables und 3D Warehouse ohne diese Karte; ASUS führt keine 3D-Dateien | [ältere TUF, RTX 3070 Ti](https://sketchfab.com/3d-models/rtx-3070-ti-asus-tuf-c159abe187b54444aaad606943f4c6d1) · 38’709 Flächen · GLB 1.9 MB · CC BY |
| Sapphire Pulse Radeon RX 9070 XT 16 GB | parametrisch · nicht gefunden | 320 × 61.6 × 120.25 | [Hersteller](https://www.sapphiretech.com/en/consumer/pulse-radeon-rx-9070-xt-16g-gddr6) | keines: Sketchfab, Printables und 3D Warehouse ohne diese Karte; Sapphire zeigt nur Fotos | [Sapphire NITRO+](https://sketchfab.com/3d-models/sapphire-nitro-rx-9070-xt-full-internals-6bc391649f5849e5b297bd341ac93b33) · 109’128 Flächen · GLB 56.2 MB · CC BY |

### Arbeitsspeicher

| Teil | Status | Masse (mm) | Masse aus | Modell dieses Teils | Ähnlich, nicht eingebaut |
|---|---|---|---|---|---|
| Kingston FURY Beast DDR5-6000, 2 × 16 GB | parametrisch · nur Link | 133.35 × 6.62 × 34.9 | [Hersteller](https://www.kingston.com/datasheets/KF560C36BBE2K2-32.pdf) | [darky.vip21, Sketchfab](https://sketchfab.com/3d-models/kingston-fury-beast-ddr5-ram-stick-2a7a6efdcb294829b26fb9503a90e572) · 150 Flächen · GLB 0.1 MB · CC BY | – |
| Kingston FURY Beast RGB DDR5-6000, 2 × 16 GB | parametrisch · nur Link | 133.35 × 7.11 × 42.23 | [Hersteller](https://www.kingston.com/datasheets/KF560C36BBE2AK2-32.pdf) | [ViAnRealStudio, Sketchfab](https://sketchfab.com/3d-models/memory-kingston-ddr5-c2536a10badc4949917cf2f6a7ea95d2) · 4’058 Flächen · kein Download, keine Lizenz | – |
| Kingston FURY Beast DDR5-5600, 2 × 16 GB | parametrisch · nur Link | 133.35 × 6.62 × 34.9 | [Hersteller](https://www.kingston.com/datasheets/KF556C36BBEK2-32.pdf) | [darky.vip21, Sketchfab](https://sketchfab.com/3d-models/kingston-fury-beast-ddr5-ram-stick-2a7a6efdcb294829b26fb9503a90e572) (gleiche Serie) · GLB 0.1 MB · CC BY | – |
| Kingston FURY Beast DDR5-6000, 2 × 32 GB | parametrisch · nur Link | 133.35 × 6.62 × 34.9 | [Hersteller](https://www.kingston.com/datasheets/KF560C36BBEK2-64.pdf) | [darky.vip21, Sketchfab](https://sketchfab.com/3d-models/kingston-fury-beast-ddr5-ram-stick-2a7a6efdcb294829b26fb9503a90e572) (gleiche Serie) · GLB 0.1 MB · CC BY | – |
| KLEVV FIT V DDR5-6000, 2 × 16 GB | parametrisch · nur Link | 136.34 × 6.2 × 33.21 | [Hersteller](https://www.klevv.com/ken/products_details/memory/Klevv_FITV) | [Maayan080, Sketchfab](https://sketchfab.com/3d-models/klevv-fit-v-ddr5-white-32-gb-memory-kit-65d7a85717034b64b3a7c3c24456f824) (weiss, «AI-assisted») · 52’806 Flächen · GLB 3.2 MB · CC BY | – |

### SSDs

| Teil | Status | Masse (mm) | Masse aus | Modell dieses Teils | Ähnlich, nicht eingebaut |
|---|---|---|---|---|---|
| Samsung 990 PRO 2 TB | parametrisch · nur Link | 80 × 22 × 2.3 | [Hersteller](https://download.semiconductor.samsung.com/resources/data-sheet/Samsung_NVMe_SSD_990_PRO_Datasheet_Rev.1.0.pdf) | [PolyDavid, Sketchfab](https://sketchfab.com/3d-models/samsung-990-pro-ssd-6ada64c9ba734e499978a084e68ec3df) · 236 Flächen · GLB 0.2 MB · CC BY | – |
| Samsung 990 PRO 1 TB | parametrisch · nur Link | 80 × 22 × 2.3 | [Hersteller](https://download.semiconductor.samsung.com/resources/data-sheet/Samsung_NVMe_SSD_990_PRO_Datasheet_Rev.1.0.pdf) | [lime.ball, Sketchfab](https://sketchfab.com/3d-models/m2-nvme-ssd-samsung-990-pro-1tb-3d-model-41b7bfda7eab40f8b13330913fd66fc2) · 2’052 Flächen · GLB 1.9 MB · CC BY | – |
| Samsung 990 EVO Plus 2 TB | parametrisch · nur Link | 80.15 × 22.15 × 2.38 | [Hersteller](https://download.semiconductor.samsung.com/resources/data-sheet/samsung_nvme_ssd_990_evo_plus_datasheet_rev.1.0.pdf) | [Cashierob, Sketchfab](https://sketchfab.com/3d-models/1tb-m2-ssd-990-evo-plus-samsung-18c62a03537441a390a643e5f383c096) (1 TB, Textur aus dem Netz) · 4’484 Flächen · GLB 2.0 MB · CC BY | – |
| Crucial T500 2 TB | parametrisch · nicht gefunden | 80 × 22 × ? | ungeprüft | keines: Sketchfab, Printables und 3D Warehouse ohne Treffer, auch die Websuche auf GrabCAD, Thingiverse und TraceParts nichts | [generische M.2-SSD](https://sketchfab.com/3d-models/m2-ssd-free-9965ed46375b49ee9b6f13c072fb51b4) · 236 Flächen · GLB 0.2 MB · CC BY |

### Netzteile

| Teil | Status | Masse (mm) | Masse aus | Modell dieses Teils | Ähnlich, nicht eingebaut |
|---|---|---|---|---|---|
| Corsair RM850e (2025) 850 W | parametrisch · nicht gefunden | 140 × 150 × 86 | ungeprüft | keines: Sketchfab und 3D Warehouse ohne RM850e, auch die Websuche auf GrabCAD, Printables und Thingiverse | [RM1000e](https://sketchfab.com/3d-models/corsair-rm1000e-1000w-psu-cp-9020250-754329143d244276a5761c4773365bc4) («AI-generated») · 257’546 Flächen · GLB 15.2 MB · CC BY |
| Corsair RM850x 850 W | parametrisch · nur Link | 160 × 150 × 86 | ungeprüft | [3D Warehouse, RM850X](https://3dwarehouse.sketchup.com/warehouse/v1.0/entities/573a702b-07ee-42fe-ae30-1072a17a3315) · SKP/GLB · 2’728 Polygone, 6.5 MB · 3DW | [generisches ATX-Netzteil](https://sketchfab.com/3d-models/m1000-inspired-by-corsair-hx1000-free-6d122273398b446a876600401ba08b55) · GLB 6.7 MB · CC BY |
| Seasonic Focus GX-850 V4 ATX 3.1 | parametrisch · nicht gefunden | 140 × 150 × 86 | ungeprüft | keines: Sketchfab, 3D Warehouse, GrabCAD und TraceParts ohne Treffer; kein Hersteller-CAD auffindbar | [generisches ATX-Netzteil](https://sketchfab.com/3d-models/m1000-inspired-by-corsair-hx1000-free-6d122273398b446a876600401ba08b55) · 16’526 Flächen · GLB 6.7 MB · CC BY |
| be quiet! Pure Power 13 M 850 W | parametrisch · nicht gefunden | 160 × 150 × 86 | [Hersteller](https://www.bequiet.com/en-eur/products/pure-power-13-m-850w) | keines: Sketchfab, 3D Warehouse und GrabCAD ohne dieses Netzteil; kein CAD von be quiet! gefunden | [ältere Pure Power](https://sketchfab.com/3d-models/be-quiet-pure-power-7e91649f598247009658d0eb6fc9f73e) · 15’678 Flächen · GLB 1.9 MB · CC BY |

### Lüfter

| Teil | Status | Masse (mm) | Masse aus | Modell dieses Teils | Ähnlich, nicht eingebaut |
|---|---|---|---|---|---|
| be quiet! Pure Wings 3 120mm PWM | parametrisch · nicht gefunden | 120 × 120 × 25 | [Hersteller](https://www.bequiet.com/en-row/products/pure-wings-3-120mm-pwm) | keines: Sketchfab, Printables, GrabCAD und 3D Warehouse nur mit Vorgängern, Zubehör oder anderen Serien; be quiet! liefert nur Drehbilder (JPG) | [generischer Lüfter](https://sketchfab.com/3d-models/computer-cooler-pc-fan-50adf2b7b06f42588825ab7f31f7ca87) · 14’948 Dreiecke · GLB 7.6 MB · CC BY |
| be quiet! Silent Wings 4 120mm PWM | parametrisch · nicht gefunden | 120 × 120 × 25 | [Hersteller](https://www.bequiet.com/en-row/products/silent-wings-4-120mm-pwm) | keines: Sketchfab, Printables, GrabCAD und 3D Warehouse nur mit Vorgängern, Zubehör oder anderen Serien; be quiet! liefert nur Drehbilder (JPG) | [generischer Lüfter](https://sketchfab.com/3d-models/computer-cooler-pc-fan-50adf2b7b06f42588825ab7f31f7ca87) · 14’948 Dreiecke · GLB 7.6 MB · CC BY |
| be quiet! Light Wings LX 120mm PWM | parametrisch · nicht gefunden | 120 × 120 × 25 | [Hersteller](https://www.bequiet.com/en-row/products/bl120) | keines: Sketchfab, Printables, GrabCAD und 3D Warehouse nur mit Vorgängern, Zubehör oder anderen Serien; be quiet! liefert nur Drehbilder (JPG) | [generischer ARGB-Lüfter](https://sketchfab.com/3d-models/argb-pc-case-fan-b263f4e89fd641759c04b02faaf2e94d) · 4’080 Dreiecke · GLB 0.2 MB · CC BY |
| be quiet! Pure Wings 3 140mm PWM | parametrisch · nicht gefunden | 140 × 140 × 25 | [Hersteller](https://www.bequiet.com/en-row/products/pure-wings-3-140mm-pwm) | keines: Sketchfab, Printables, GrabCAD und 3D Warehouse nur mit Vorgängern, Zubehör oder anderen Serien; be quiet! liefert nur Drehbilder (JPG) | – |

## Was noch helfen würde

- Die Sketchfab-Dateien mit einem Konto herunterladen, vor allem NH-D15, Kingston, KLEVV und Samsung. Dann kann ich sie prüfen und einbauen.
- Lian Li (STEP) und Arctic (GLB) um eine Erlaubnis für die Website fragen.
- Herstellerangaben im Browser nachprüfen, die sich nicht abrufen liessen:
  - Gigabyte B650 Eagle AX: Laut Suche nimmt ein M.2-Platz auch längere SSDs, und es gibt HDMI und DisplayPort.
  - Corsair RM850x: Die drei 8-Pin-Kabel stammen aus Suchauszügen. Für beide Corsair nennt die Suche «Cybenetics Gold» statt «80 Plus Gold».
  - Noctua NH-D15: Länge und Breite aus Suchauszügen. Die Suche nennt als Höhe auch 168 statt 165 mm.
  - Seasonic Focus GX und Crucial T500.
- Der Intel Core Ultra 7 265K als Boxversion gilt bei Intel als eingestellt.

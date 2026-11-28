# Cales de Menorca: vent i bany

Web estàtica (PWA-ready) que mostra, hora a hora, quines cales tenen menys risc de brutícia i meduses segons el vent.

## Com funciona
1. `scripts/build-forecast.mjs` baixa el vent horari (Open-Meteo, 1 petició per a totes les cales, ahir + 3 dies) i escriu `public/forecast.json`.
2. `public/index.html` calcula el model al navegador: component de vent cap a la boca de la cala + inèrcia del mar (mitjana mòbil exponencial amb temps `tau` per cala) i ho pinta sobre un mapa MapLibre.
3. GitHub Actions repeteix el pas 1 cada hora i publica a GitHub Pages.

## Provar-ho en local
```
npm run start      # Node 18+; baixa dades i serveix public/
```

## Per ajustar
- `data/coves.json`: [nom, lat, lon, orientació de la boca (°), tau en hores]. Les coordenades i orientacions són aproximades: revisa-les.
- `MODEL=ecmwf_ifs025 npm run forecast`: canvia de model meteorològic. Compara'ls amb observacions reals; l'AEMET HARMONIE-AROME (OpenData d'AEMET) seria la millor opció si Open-Meteo no el serveix per a Balears.
- Llindars de color i fórmula: funcions `col`, `series` i `on` a `index.html`.
- Producció: canvia els mosaics d'OpenStreetMap (ús limitat) per un proveïdor propi (MapTiler, IDEIB...).

## Següents passos
Reports d'usuaris (meduses/algues) per calibrar `tau` i llindars; PWA (manifest + service worker) i empaquetat amb Capacitor; avís de seguretat per vent fort de terra.

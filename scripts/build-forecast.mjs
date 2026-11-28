// Baixa el vent horari de totes les cales i escriu public/forecast.json
import { readFileSync, writeFileSync } from 'node:fs';
const coves = JSON.parse(readFileSync('data/coves.json', 'utf8'))
  .map(([name, lat, lon, face, tau]) => ({ name, lat, lon, face, tau }));
const model = process.env.MODEL || 'best_match'; // prova'n d'altres: ecmwf_ifs025, icon_eu...
const url = new URL('https://api.open-meteo.com/v1/forecast');
url.search = new URLSearchParams({
  latitude: coves.map(c => c.lat).join(','), longitude: coves.map(c => c.lon).join(','),
  hourly: 'wind_speed_10m,wind_direction_10m', wind_speed_unit: 'ms',
  timezone: 'Europe/Madrid', past_days: '1', forecast_days: '3', models: model,
});
const res = await fetch(url);
if (!res.ok) throw new Error(`Open-Meteo ${res.status}: ${await res.text()}`);
const json = await res.json();
const data = Array.isArray(json) ? json : [json];
if (data.length !== coves.length) throw new Error('Resposta inesperada');
const out = {
  generated: new Date().toISOString(), model, time: data[0].hourly.time,
  coves: coves.map((c, i) => {
    const h = data[i].hourly;
    if (h.wind_speed_10m.some(v => v == null)) throw new Error(`Dades buides a ${c.name} (model ${model})`);
    return { ...c, spd: h.wind_speed_10m.map(v => +v.toFixed(1)), dir: h.wind_direction_10m.map(Math.round) };
  }),
};
writeFileSync('public/forecast.json', JSON.stringify(out));
console.log(`OK: ${coves.length} cales, ${out.time.length} hores, model ${model}`);

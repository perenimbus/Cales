// Baixa el vent horari de totes les cales i escriu public/forecast.json
// AROME HD (1,5 km, ~2 dies) per a les primeres hores + ARPEGE Europa (11 km, 4 dies) per la resta.
import { readFileSync, writeFileSync } from 'node:fs';
const coves = JSON.parse(readFileSync('data/coves.json', 'utf8'))
  .map(([name, lat, lon, face, tau]) => ({ name, lat, lon, face, tau }));
const HD = process.env.HD_MODEL || 'meteofrance_arome_france_hd';
const FB = process.env.FB_MODEL || 'meteofrance_arpege_europe';
const url = new URL('https://api.open-meteo.com/v1/forecast');
url.search = new URLSearchParams({
  latitude: coves.map(c => c.lat).join(','), longitude: coves.map(c => c.lon).join(','),
  hourly: 'wind_speed_10m,wind_direction_10m', wind_speed_unit: 'ms',
  timezone: 'Europe/Madrid', past_days: '1', forecast_days: '4', models: `${HD},${FB}`,
});
const res = await fetch(url);
if (!res.ok) throw new Error(`Open-Meteo ${res.status}: ${await res.text()}`);
const json = await res.json();
const data = Array.isArray(json) ? json : [json];
if (data.length !== coves.length) throw new Error('Resposta inesperada');

const built = coves.map((c, i) => {
  const h = data[i].hourly, g = (v, m) => h[`${v}_${m}`];
  const sH = g('wind_speed_10m', HD), dH = g('wind_direction_10m', HD);
  const sF = g('wind_speed_10m', FB), dF = g('wind_direction_10m', FB);
  if (!sH || !sF) throw new Error('Falten dades dels models (noms de model incorrectes?)');
  const hd = sH.map((v, k) => v != null && dH[k] != null);
  return { ...c, hd, spd: sH.map((v, k) => (hd[k] ? v : sF[k])), dir: dH.map((v, k) => (hd[k] ? v : dF[k])) };
});
// Retalla fins a la darrera hora amb dades a totes les cales
const n = Math.min(...built.map(c => { const k = c.spd.findIndex(v => v == null); return k < 0 ? c.spd.length : k; }));
if (n < 24) throw new Error('Massa poques dades vàlides');
const out = {
  generated: new Date().toISOString(), model: `${HD} + ${FB}`, time: data[0].hourly.time.slice(0, n),
  coves: built.map(c => ({ ...c, hd: c.hd.slice(0, n).map(Number), spd: c.spd.slice(0, n).map(v => +v.toFixed(1)), dir: c.dir.slice(0, n).map(Math.round) })),
};
writeFileSync('public/forecast.json', JSON.stringify(out));
const nHd = out.coves[0].hd.filter(Boolean).length;
console.log(`OK: ${coves.length} cales, ${n} hores (${nHd} amb AROME HD)`);


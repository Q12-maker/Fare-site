// Construye mundo/datos.js (países + mapa proyectado) y mundo/banderas/*.svg
const fs = require('fs'), path = require('path');
const OUT = process.argv[2];
const wc = require('world-countries');
const topo = require('topojson-client'), simp = require('topojson-simplify');
const d3 = require('d3-geo');
const { optimize } = require('svgo');
const X = require('./capitales.js');
const sel = wc.filter(x => x.unMember || ['VA', 'PS'].includes(x.cca2));
const dn = new Intl.DisplayNames(['es'], { type: 'language' });
const REG = { Africa: 'África', Americas: 'América', Asia: 'Asia', Europe: 'Europa', Oceania: 'Oceanía' };
function idioma(k) { if (X.idioma[k]) return X.idioma[k]; let e; try { e = dn.of(k); } catch (_) {} return e && e !== k ? e : k; }

let t = require('world-atlas/countries-50m.json');
t = simp.presimplify(t);
t = simp.simplify(t, simp.quantile(t, 0.35));
const geos = t.objects.countries.geometries;
const W = 2000, H = 1000;
const fc = topo.feature(t, t.objects.countries);
const sinAnt = { type: 'FeatureCollection', features: fc.features.filter(f => f.id !== '010') };
const proy = d3.geoNaturalEarth1().fitExtent([[10, 10], [W - 10, H - 10]], sinAnt);
const camino = d3.geoPath(proy);
function red(d) { return d ? d.replace(/(\d+\.\d)\d+/g, '$1').replace(/\.0(?=\D|$)/g, '') : ''; }
const UNIR = { Somaliland: '706', 'N. Cyprus': '196' };
const porId = {}, fondo = [];
fc.features.forEach(f => {
  if (f.id === '010') return;
  const id = f.id || UNIR[f.properties.name];
  const d = red(camino(f));
  if (id && sel.some(x => x.ccn3 === id) && (f.id || UNIR[f.properties.name])) (porId[id] = porId[id] || []).push({ d, f });
  else fondo.push(d);
});
const paises = sel.map(x => {
  const g = porId[x.ccn3];
  let d = '', cx, cy, bb;
  if (g) {
    d = g.map(p => p.d).join('');
    const ppal = g.reduce((a, b) => d3.geoArea(a.f) > d3.geoArea(b.f) ? a : b).f;
    [cx, cy] = camino.centroid(ppal);
    // encuadre: el polígono más grande (Francia sin Guayana, EE. UU. sin Alaska…), más lo que esté cerca de él
    const polis = [];
    g.forEach(p => { const gm = p.f.geometry; (gm.type === 'MultiPolygon' ? gm.coordinates : [gm.coordinates]).forEach(c => polis.push({ type: 'Polygon', coordinates: c })); });
    const mayor = polis.reduce((a, b) => d3.geoArea(a) > d3.geoArea(b) ? a : b);
    const bm = camino.bounds(mayor), tm = Math.max(bm[1][0] - bm[0][0], bm[1][1] - bm[0][1]);
    const cerca = polis.filter(q => { const bq = camino.bounds(q); return bq[0][0] > bm[0][0] - tm * .6 && bq[1][0] < bm[1][0] + tm * .6 && bq[0][1] > bm[0][1] - tm * .6 && bq[1][1] < bm[1][1] + tm * .6; });
    const b = camino.bounds({ type: 'GeometryCollection', geometries: cerca });
    bb = b.flat().map(v => Math.round(v));
  }
  const ll = proy([x.latlng[1], x.latlng[0]]);
  if (!g || isNaN(cx)) { [cx, cy] = ll; bb = [cx - 2, cy - 2, cx + 2, cy + 2].map(Math.round); }
  // centroides que caen mal (Francia con Guayana, EE. UU. con Alaska, etc.) ya usan la parte mayor
  const langs = (X.soloIdiomas[x.cca2] || Object.keys(x.languages || {})).concat(X.masIdiomas[x.cca2] || []);
  const natD = Object.assign({}, x.name.native, X.nativo[x.cca2] || {});
  const nat = [];
  langs.forEach(k => { const n = ['nzs','zib'].includes(k) ? null : natD[k]; if (n && !nat.some(z => z.n === n.common && z.l === idioma(k))) nat.push({ l: idioma(k), n: n.common, o: n.official }); });
  if (x.cca2 === 'RU') bb = [1000, bb[1], bb[2], bb[3]];
  const tam = Math.max(bb[2] - bb[0], bb[3] - bb[1]);
  return {
    c: x.cca2, es: X.nombre[x.cca2] || x.translations.spa.common, of: X.oficial[x.cca2] || x.translations.spa.official,
    cap: X.cap[x.cca2] || x.capital[0], capN: X.nota[x.cca2] || '',
    id: langs.map(idioma), nat, r: REG[x.region], sr: x.subregion,
    x: Math.round(cx * 10) / 10, y: Math.round(cy * 10) / 10, bb, pq: tam < 9 ? 1 : 0, d
  };
});
const sinCap = paises.filter(p => !X.cap[p.c]).map(p => p.c + ':' + p.cap);
if (sinCap.length) console.log('capitales sin traducir:', sinCap.join(', '));
fs.mkdirSync(path.join(OUT, 'banderas'), { recursive: true });
let pesoB = 0;
sel.forEach(x => {
  const src = fs.readFileSync(require.resolve('flag-icons/flags/4x3/' + x.cca2.toLowerCase() + '.svg'), 'utf8');
  const o = optimize(src, { multipass: true, floatPrecision: 2 }).data;
  pesoB += o.length; fs.writeFileSync(path.join(OUT, 'banderas', x.cca2.toLowerCase() + '.svg'), o);
});
const js = '/* Datos del juego: 193 países de la ONU + Vaticano y Palestina. Fuente: world-countries (mledoze, ODbL), mapa Natural Earth 1:50m (dominio público), banderas flag-icons (MIT). Generado con construir.js */\n' +
  'window.MUNDO={W:' + W + ',H:' + H + ',esfera:' + JSON.stringify(red(camino({type:'Sphere'}))) + ',grat:' + JSON.stringify(red(camino(d3.geoGraticule().step([30, 30])()))) + ',fondo:' + JSON.stringify(fondo.join('')) + ',paises:' + JSON.stringify(paises) + '};\n';
fs.writeFileSync(path.join(OUT, 'datos.js'), js);
console.log('países', paises.length, 'datos.js', (js.length / 1024).toFixed(0) + ' KB', 'banderas', (pesoB / 1024).toFixed(0) + ' KB', 'pequeños', paises.filter(p => p.pq).map(p => p.c).join(','));

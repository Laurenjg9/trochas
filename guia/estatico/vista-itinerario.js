import { $, esc, recado } from './comun.js';
import { hora, duracion, pesos, estadoDePlan, calcularDia, presupuesto } from './motor.js';
import { V, L, E, historia, cambiar, deshacer, arrancar } from './viaje.js';

let dia = 1;

// --- Itinerario
const mismoPlan = p => JSON.stringify(estadoDePlan(V, p.id).dias) === JSON.stringify(E.dias);
function pintarPlanes() {
  $('planes').innerHTML = V.planes.map(p => {
    const e = { ...E, dias: estadoDePlan(V, p.id).dias };
    return `<button type="button" id="plan-${p.id}" data-plan="${p.id}" aria-pressed="${mismoPlan(p)}"><b>${esc(p.nombre)}</b><small>${esc(p.texto)}</small><em>${pesos(Math.round(presupuesto(V, e).persona / 1000) * 1000)} por\u00a0persona</em></button>`;
  }).join('');
}
function pintarDias() {
  $('dias').innerHTML = V.dias.map((d, i) => {
    const n = E.dias[i].paradas.length, a = calcularDia(V, E, i).avisos;
    const t = a ? `${a} aviso${a > 1 ? 's' : ''}` : n ? `${n} paradas` : 'En carretera';
    return `<button type="button" role="tab" id="tab-${i}" data-dia="${i}" aria-selected="${i === dia}" style="--c:${d.color}">${esc(d.corto)}<small>${t}</small></button>`;
  }).join('');
}

const NOMBRES = { origen: () => V.origenes[E.origen].nombre, escala: () => V.ruta.escala.nombre, hospedaje: () => 'las cabañas' };
function fila(x, n) {
  if (x.tipo === 'tramo') {
    const d = NOMBRES[x.hasta]?.() || L[x.hasta]?.nombre;
    return `<li class="tramo">${duracion(x.min)} ${x.pie ? 'a pie' : 'en carro'} hasta ${esc(d)} (${String(x.km).replace('.', ',')} km)${x.bogota && !x.aviso ? `, por Bogotá hacia las ${hora(x.bogota)}` : ''}${x.aviso ? `<p class="alerta">${esc(x.aviso)}</p>` : ''}</li>`;
  }
  if (x.tipo !== 'parada') return `<li class="punta"><b>${hora(x.t)}</b> ${esc(x.nombre)}${x.aviso ? `<p class="alerta">${esc(x.aviso)}</p>` : ''}</li>`;
  const otros = V.dias.map((d, i) => i === dia || d.tipo === 'salida' ? '' : `<option value="${i}">${esc(d.nombre)}</option>`).join('');
  const nom = esc(x.lugar.nombre);
  return `<li class="parada" data-i="${x.n}" data-n="${n}"><div>
    <span class="hora">${hora(x.t)} a ${hora(x.t + x.min)}</span><span class="nom">${nom}</span>
    <button type="button" class="asa" tabindex="-1" aria-hidden="true" title="Arrastrar"><svg width="18" height="22" fill="currentColor"><path d="M3 3h4v4H3zM11 3h4v4h-4zM3 9h4v4H3zM11 9h4v4h-4zM3 15h4v4H3zM11 15h4v4h-4z"/></svg></button>
    ${x.aviso ? `<p class="alerta">${esc(x.aviso)}</p>` : x.espera ? `<p class="alerta">Esperan ${duracion(x.espera)} a que abra.</p>` : ''}
    <div class="mandos"><button type="button" data-a="menos" aria-label="Menos tiempo en ${nom}" ${x.min <= 15 ? 'disabled' : ''}>−</button><span class="dur">${duracion(x.min)}</span><button type="button" data-a="mas" aria-label="Más tiempo en ${nom}">+</button>
    <button type="button" data-a="sube" aria-label="Subir ${nom}" ${x.n ? '' : 'disabled'}>↑</button><button type="button" data-a="baja" aria-label="Bajar ${nom}" ${x.n < E.dias[dia].paradas.length - 1 ? '' : 'disabled'}>↓</button>
    <select aria-label="Pasar ${nom} a otro día"><option value="">Pasar a…</option>${otros}</select><button type="button" class="quitar" data-a="quita" aria-label="Quitar ${nom}">Quitar</button></div></div></li>`;
}
function pintarLinea(r) {
  const d = V.dias[dia], paradas = r.eventos.filter(x => x.tipo === 'parada');
  document.querySelector('.tablero').style.setProperty('--c', d.color);
  $('dia-titulo').textContent = `${d.nombre}: ${d.titulo}`;
  $('dia-resumen').textContent = `${paradas.length ? `${paradas.length} paradas, ` : ''}${Math.round(r.km)} km, terminan a las ${hora(r.fin)}`;
  $('hora-dia').value = E.dias[dia].hora;
  let n = 0;
  $('linea').innerHTML = r.eventos.map(x => fila(x, x.tipo === 'parada' ? ++n : '')).join('');
  $('agregar').hidden = d.tipo === 'salida'; $('agregar').style.display = d.tipo === 'salida' ? 'none' : '';
  const puestos = new Set(E.dias.flatMap(x => x.paradas.map(p => p[0])));
  const op = x => `<option value="${x.id}">${esc(x.nombre)}</option>`;
  $('nuevo').innerHTML = `<option value="">Elegir…</option><optgroup label="Sin agendar">${V.lugares.filter(x => !puestos.has(x.id)).map(op).join('')}</optgroup><optgroup label="Pausas">${V.comodines.map(op).join('')}</optgroup>`;
  $('deshacer').disabled = !historia.length;
}

// --- Mapa
const mapa = window.L.map('mapa', { scrollWheelZoom: false }).setView(V.centro, 13);
window.L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' }).addTo(mapa);
const capa = window.L.layerGroup().addTo(mapa);
const pin = (texto, clase, color, t = 30) => window.L.divIcon({ html: `<div class="pin ${clase}" style="--c:${color};width:${t}px;height:${t}px">${texto}</div>`, className: '', iconSize: [t, t] });
let vista = '';
function pintarMapa(r) {
  capa.clearLayers();
  const d = V.dias[dia], o = V.origenes[E.origen], casa = V.hospedaje.punto, esc1 = V.ruta.escala.punto;
  const punto = n => ({ origen: o.punto, escala: esc1, hospedaje: casa })[n] || L[n].punto;
  const linea = (pts, extra) => window.L.polyline(pts, { color: d.color, weight: 5, opacity: .8, ...extra }).addTo(capa);
  const marca = (p, icono, html) => window.L.marker(p, { icon: icono }).addTo(capa).bindPopup(html);
  const todos = [];
  r.eventos.filter(x => x.tipo === 'tramo').forEach(x => {
    const lados = [x.desde, x.hasta];
    if (lados.includes('origen')) { linea(V.trazos[E.origen]); todos.push(...V.trazos[E.origen]); }
    else if (lados.includes('escala')) { linea(V.trazos.principal); todos.push(...V.trazos.principal); }
    else { linea([punto(x.desde), punto(x.hasta)], { dashArray: '2 9', lineCap: 'round' }); todos.push(punto(x.desde), punto(x.hasta)); }
  });
  const enDia = new Map(); let n = 0;
  r.eventos.filter(x => x.tipo === 'parada').forEach(x => { n++; if (x.nodo) enDia.set(x.id, [...(enDia.get(x.id) || []), n]); });
  if (d.tipo !== 'salida') {
    V.lugares.filter(x => x.punto && !enDia.has(x.id)).forEach(x => marca(x.punto, pin('', 'gris', '', 14), `<b>${esc(x.nombre)}</b>${esc(x.zona)}`));
    marca(casa, pin('<svg width="18" height="18" fill="#fff"><path d="M1 9 9 2l8 7v8h-5v-5H6v5H1z"/></svg>', 'cama', '', 32), `<b>${esc(V.hospedaje.nombre)}</b>${esc(E.direccion || V.hospedaje.zona + ' (aproximado)')}`);
  }
  if (d.tipo !== 'normal') marca(esc1, pin('', '', d.color, 18), `<b>${esc(V.ruta.escala.nombre)}</b>`);
  if (d.tipo === 'salida' || d.tipo === 'regreso') marca(o.punto, pin('', '', d.color, 18), `<b>${esc(o.nombre)}</b>`);
  enDia.forEach((ns, id) => marca(L[id].punto, pin(ns.join('·'), '', d.color), `<b>${esc(L[id].nombre)}</b>${esc(L[id].zona)}`));
  const nueva = dia + JSON.stringify(E.dias[dia].paradas.map(p => p[0])) + E.origen;
  if (nueva !== vista && todos.length) { vista = nueva; mapa.invalidateSize(); mapa.fitBounds(todos, { padding: [36, 36], maxZoom: 16, animate: false }); }

  const saltos = r.eventos.filter(x => x.tipo === 'tramo').flatMap((x, i) => i ? [x.hasta] : [x.desde, x.hasta]).map(x => x === 'hospedaje' && E.direccion ? E.direccion : punto(x).join(','));
  $('gmaps').hidden = saltos.length < 2;
  if (saltos.length > 1) $('gmaps').href = 'https://www.google.com/maps/dir/?' + new URLSearchParams({ api: 1, origin: saltos[0], destination: saltos.at(-1), waypoints: saltos.slice(1, -1).slice(0, 9).join('|'), travelmode: 'driving' });
}

function pintar() { const r = calcularDia(V, E, dia); pintarPlanes(); pintarDias(); pintarLinea(r); pintarMapa(r); }

// --- Eventos
$('planes').onclick = e => { const b = e.target.closest('[data-plan]'); if (b) { cambiar(s => { s.dias = estadoDePlan(V, b.dataset.plan).dias; }); recado('Plan cambiado.', 'Deshacer', deshacer); } };
$('dias').onclick = e => { const b = e.target.closest('[data-dia]'); if (b) { dia = +b.dataset.dia; pintar(); } };
$('dias').onkeydown = e => { const s = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (s) { dia = (dia + s + V.dias.length) % V.dias.length; pintar(); $('tab-' + dia).focus(); } };
$('hora-dia').onchange = e => { if (e.target.value) cambiar(s => { s.dias[dia].hora = e.target.value; }); };
$('linea').onclick = e => {
  const b = e.target.closest('[data-a]'); if (!b) return;
  const i = +b.closest('li').dataset.i, a = b.dataset.a;
  cambiar(s => {
    const p = s.dias[dia].paradas, x = p[i], min = x[1] || L[x[0]].minutos;
    if (a === 'menos') x[1] = Math.max(15, min - 15);
    if (a === 'mas') x[1] = Math.min(480, min + 15);
    if (a === 'sube') p.splice(i - 1, 0, p.splice(i, 1)[0]);
    if (a === 'baja') p.splice(i + 1, 0, p.splice(i, 1)[0]);
    if (a === 'quita') p.splice(i, 1);
  });
  const j = a === 'sube' ? i - 1 : a === 'baja' ? i + 1 : i;
  const fila = $('linea').querySelector(`[data-i="${j}"]`);
  (fila?.querySelector(`[data-a="${a}"]:not(:disabled)`) || fila?.querySelector('[data-a=mas]'))?.focus({ preventScroll: true });
};
$('linea').onchange = e => {
  if (!e.target.value) return;
  const i = +e.target.closest('li').dataset.i, j = +e.target.value;
  cambiar(s => { s.dias[j].paradas.push(s.dias[dia].paradas.splice(i, 1)[0]); });
  recado(`Pasó al ${V.dias[j].nombre.toLowerCase()}.`, 'Deshacer', deshacer);
};
new window.Sortable($('linea'), {
  handle: '.asa', draggable: '.parada', ghostClass: 'fantasma', animation: 140, forceFallback: true,
  onEnd: () => { const orden = [...$('linea').querySelectorAll('.parada')].map(x => +x.dataset.i); if (orden.every((x, i) => x === i)) return pintar(); cambiar(s => { const p = s.dias[dia].paradas; s.dias[dia].paradas = orden.map(i => p[i]); }); },
});
$('nuevo').onchange = e => { const id = e.target.value; if (id) cambiar(s => { s.dias[dia].paradas.push([id, null]); }); };
$('deshacer').onclick = deshacer;

arrancar(pintar);

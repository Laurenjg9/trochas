import { $, esc, recado } from './comun.js';
import { aMin, duracion, pesos, franjas, calcularDia } from './motor.js';
import { V, L, E, cambiar, deshacer, arrancar } from './viaje.js';

let filtro = 'todos';
const TIPOS = { todos: 'Todos', imperdible: 'Imperdibles', museo: 'Museos', historia: 'Historia', naturaleza: 'Naturaleza', aventura: 'Aventura', arquitectura: 'Arquitectura', arte: 'Arte', comida: 'Comida', libre: 'Sin agendar' };
const CERTEZA = { oficial: 'Fuente oficial', tercero: 'Fuente de terceros', confirmar: 'Por confirmar' };
const VIAJE = V.dias.filter(d => d.tipo !== 'salida');
const corta = h => { const m = aMin(h), a = Math.floor(m / 60); return `${a % 12 || 12}${m % 60 ? ':' + String(m % 60).padStart(2, '0') : ''}`; };
function horarios(l) {
  if (!l.horario) return esc(l.horario_texto || 'Abierto siempre');
  const grupos = [];
  VIAJE.forEach(d => {
    const f = franjas(l, d), t = f.length ? f.map(([a, c]) => `${corta(a)} a ${corta(c)}${aMin(c) >= 720 ? ' p. m.' : ' a. m.'}`).join(' y ') : 'cerrado', u = grupos.at(-1);
    if (u?.t === t) u.d.push(d); else grupos.push({ t, d: [d] });
  });
  const dd = d => d.corto.slice(0, 3);
  return grupos.map(g => `${g.d.length === VIAJE.length ? 'Todos los días' : g.d.length > 1 ? `${dd(g.d[0])} a ${dd(g.d.at(-1))}` : dd(g.d[0])}: ${g.t}`).join('<br>');
}
function precioTexto(l) {
  if (!l.precio) return 'Por confirmar';
  const [a, n] = l.precio;
  if (l.tipo === 'comida') return 'Según consumo';
  if (!a) return 'Gratis';
  const base = a === n ? pesos(a) : `${pesos(a)}, niños ${pesos(n)}`;
  return l.precio_semana ? `${base}<br>Viernes ${pesos(l.precio_semana[0])}, niños ${pesos(l.precio_semana[1])}` : base;
}
function pintarFichas() {
  const donde = {}; E.dias.forEach((d, i) => d.paradas.forEach(p => (donde[p[0]] ||= new Set()).add(i)));
  const imp = V.lugares.filter(l => l.imperdible), van = imp.filter(l => donde[l.id]);
  $('imperdibles').textContent = van.length === imp.length ? `Los ${imp.length} imperdibles ya están en el plan. Toquen un día para agregar o quitar un lugar.`
    : `Van ${van.length} de ${imp.length} imperdibles. Faltan ${imp.filter(l => !donde[l.id]).map(l => l.nombre).join(', ')}.`;
  $('tipos').innerHTML = Object.entries(TIPOS).map(([k, t]) => `<button type="button" id="tipo-${k}" data-tipo="${k}" aria-pressed="${k === filtro}">${t}</button>`).join('');
  const plano = s => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase(), q = plano($('buscar').value.trim());
  const lista = V.lugares.filter(l => (filtro === 'todos' || (filtro === 'imperdible' ? l.imperdible : filtro === 'libre' ? !donde[l.id] : l.tipo === filtro)) && (!q || plano(l.nombre + l.zona + l.descripcion).includes(q)));
  $('fichas').innerHTML = lista.map(l => `<article class="ficha"><div class="marcas">${l.imperdible ? '<span class="marca">Imperdible</span>' : ''}${l.extra ? '<span class="marca idea">Idea extra</span>' : ''}${l.certeza === 'confirmar' ? '<span class="marca duda">Por confirmar</span>' : ''}</div>
    <div><h3>${esc(l.nombre)}</h3><p class="sub">${esc(l.zona)}</p></div><p>${esc(l.descripcion)}</p>
    <dl><dt>Horario</dt><dd>${horarios(l)}</dd><dt>Entrada</dt><dd>${precioTexto(l)}</dd><dt>Visita</dt><dd>${duracion(l.minutos)}</dd>${l.perros ? `<dt>Perros</dt><dd>${esc(l.perros)}</dd>` : ''}</dl>
    <p>${esc(l.consejo)}</p><p class="sub">${l.fuente ? `<a href="${esc(l.fuente)}" target="_blank" rel="noopener">${CERTEZA[l.certeza]}</a>` : CERTEZA[l.certeza]}${l.telefono ? `, <a href="tel:+57${l.telefono.replace(/\D/g, '')}">${esc(l.telefono)}</a>` : ''}</p>
    <div class="poner" role="group" aria-label="Días para ${esc(l.nombre)}">${VIAJE.map(d => `<button type="button" id="p-${l.id}-${d.id}" data-l="${l.id}" data-d="${d.id}" style="--c:${d.color}" aria-pressed="${!!donde[l.id]?.has(d.id)}">${esc(d.corto)}</button>`).join('')}</div></article>`).join('') || '<p>Ningún lugar coincide con la búsqueda.</p>';
}

$('tipos').onclick = e => { const b = e.target.closest('[data-tipo]'); if (b) { filtro = b.dataset.tipo; pintarFichas(); $('tipo-' + filtro).focus(); } };
$('buscar').oninput = pintarFichas;
$('fichas').onclick = e => {
  const b = e.target.closest('[data-l]'); if (!b) return;
  const { l, d } = b.dataset, estaba = E.dias[d].paradas.some(p => p[0] === l);
  cambiar(s => { if (estaba) s.dias[d].paradas = s.dias[d].paradas.filter(p => p[0] !== l); else s.dias[d].paradas.push([l, null]); });
  const aviso = !estaba && calcularDia(V, E, +d).eventos.find(x => x.id === l)?.aviso;
  recado(`${L[l].nombre} ${estaba ? 'sale del' : 'entra al'} ${V.dias[d].nombre.toLowerCase()}.${aviso ? ' ' + aviso : ''}`, 'Deshacer', deshacer);
};

arrancar(pintarFichas);

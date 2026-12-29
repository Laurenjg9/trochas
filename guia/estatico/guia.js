import { aMin, hora, duracion, pesos, indice, franjas, estadoDePlan, calcularDia, precio, presupuesto, codificar, decodificar, limpiar } from './motor.js';

const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const V = JSON.parse($('datos').textContent), L = indice(V), CLAVE = 'viaje:' + V.slug;
const copia = x => JSON.parse(JSON.stringify(x));
const guardado = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const guardar = (k, x) => { try { localStorage.setItem(k, JSON.stringify(x)); } catch { /* modo privado */ } };

let E = estadoDePlan(V), dia = 1, filtro = 'todos', historia = [];
const previo = guardado(CLAVE);
if (previo) E = limpiar(V, previo);

// --- Avisos cortos
let reloj;
function recado(texto, boton, accion) {
  const r = $('recado');
  r.replaceChildren(Object.assign(document.createElement('span'), { textContent: texto }));
  if (boton) r.append(Object.assign(document.createElement('button'), { type: 'button', textContent: boton, onclick: () => { r.classList.remove('ver'); accion(); } }));
  r.classList.add('ver');
  clearTimeout(reloj); reloj = setTimeout(() => r.classList.remove('ver'), boton ? 12000 : 3500);
}

// --- Cambios de estado
function cambiar(fn) {
  historia.push(copia(E)); if (historia.length > 50) historia.shift();
  fn(E); guardar(CLAVE, E); pintar();
}
function deshacer() { if (historia.length) { E = historia.pop(); guardar(CLAVE, E); pintar(); } }

function abrirEnlace() {
  const m = location.hash.match(/^#p=([\w-]+)$/);
  if (!m) return;
  const nuevo = decodificar(V, m[1]);
  history.replaceState(null, '', location.pathname);
  if (!nuevo) return recado('El enlace llegó incompleto. Pidan que lo envíen otra vez.');
  const mio = guardado(CLAVE) && copia(E);
  nuevo.placa = E.placa; E = nuevo; guardar(CLAVE, E); pintar();
  const texto = nuevo.autor ? `Este es el plan de ${nuevo.autor}.` : 'Abrieron un plan compartido.';
  if (mio) recado(texto, 'Volver al mío', () => { E = mio; guardar(CLAVE, E); pintar(); }); else recado(texto);
}
addEventListener('hashchange', abrirEnlace);

// --- Itinerario
const mismoPlan = p => JSON.stringify(estadoDePlan(V, p.id).dias) === JSON.stringify(E.dias);
function pintarPlanes() {
  $('planes').innerHTML = V.planes.map(p => {
    const e = { ...E, dias: estadoDePlan(V, p.id).dias };
    return `<button type="button" id="plan-${p.id}" data-plan="${p.id}" aria-pressed="${mismoPlan(p)}"><b>${esc(p.nombre)}</b><small>${esc(p.texto)}</small><em>${pesos(Math.round(presupuesto(V, e).persona / 1000) * 1000)} por persona</em></button>`;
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

// --- Lugares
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

// --- Presupuesto
const CAMPOS = ['adultos', 'ninos', 'perros', 'carros', 'kmGalon', 'cabanas', 'nocheEscala', 'comida'];
function pintarPresupuesto() {
  const p = presupuesto(V, E), max = Math.max(...p.partes.map(x => x.valor)), g = E.adultos + E.ninos;
  $('persona').textContent = pesos(Math.round(p.persona / 1000) * 1000);
  $('grupo').textContent = `${pesos(Math.round(p.total / 1000) * 1000)} para ${g} persona${g > 1 ? 's' : ''} en ${E.carros} carro${E.carros > 1 ? 's' : ''}, saliendo desde ${V.origenes[E.origen].nombre}.`;
  $('cambio').textContent = [-1, 1].filter(n => E.adultos + n > 0).map(n => `Si son ${g + n}, ${pesos(Math.round(presupuesto(V, { ...E, adultos: E.adultos + n }).persona / 1000) * 1000)} por persona.`).join(' ');
  $('barras').innerHTML = p.partes.map(x => `<div class="barra"><span>${esc(x.nombre)}<small>${esc(x.nota)}</small></span><i style="width:${max ? x.valor / max * 100 : 0}%"></i><b>${pesos(x.valor)}</b></div>`).join('');
  const f = []; if (!E.cabanas) f.push('el valor de las cabañas'); if (E.perros) f.push(`lo que cobren por los perros en ${V.ruta.escala.nombre}`); if (p.sinPrecio.length) f.push(`la entrada a ${p.sinPrecio.join(' y ')}`);
  $('faltan').textContent = f.length ? `El total todavía no incluye ${f.join(' ni ')}.` : '';
  const filas = xs => xs.map(([a, b]) => `<p><span>${esc(a)}</span><b>${pesos(b)}</b></p>`).join('');
  $('detalle').innerHTML = `<h4>Entradas del grupo</h4>${filas(p.entradas) || '<p>Nada de pago en este plan</p>'}<h4>Peajes por trayecto y carro</h4>${filas([[`${V.origenes[E.origen].nombre} a ${V.ruta.escala.nombre} (estimado)`, V.origenes[E.origen].peajes], ...V.ruta.peajes.map(x => [x.nombre, x.valor])])}<p class="nota">${esc(V.ruta.nota_peajes)}</p>`;
  CAMPOS.forEach(k => { if (document.activeElement !== $(k)) $(k).value = k === 'cabanas' && !E[k] ? '' : E[k]; });
  $('origen').value = E.origen; $('placa').value = E.placa ?? '';
}

function pintar() {
  const foco = document.activeElement?.id, r = calcularDia(V, E, dia);
  pintarPlanes(); pintarDias(); pintarLinea(r); pintarMapa(r); pintarFichas(); pintarPresupuesto();
  if (foco && document.activeElement?.id !== foco) $(foco)?.focus({ preventScroll: true });
}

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
$('tipos').onclick = e => { const b = e.target.closest('[data-tipo]'); if (b) { filtro = b.dataset.tipo; pintarFichas(); $('tipo-' + filtro).focus(); } };
$('buscar').oninput = pintarFichas;
$('fichas').onclick = e => {
  const b = e.target.closest('[data-l]'); if (!b) return;
  const { l, d } = b.dataset, estaba = E.dias[d].paradas.some(p => p[0] === l);
  cambiar(s => { if (estaba) s.dias[d].paradas = s.dias[d].paradas.filter(p => p[0] !== l); else s.dias[d].paradas.push([l, null]); });
  const aviso = !estaba && calcularDia(V, E, +d).eventos.find(x => x.id === l)?.aviso;
  recado(`${L[l].nombre} ${estaba ? 'sale del' : 'entra al'} ${V.dias[d].nombre.toLowerCase()}.${aviso ? ' ' + aviso : ''}`, 'Deshacer', deshacer);
};
$('origen').innerHTML = Object.entries(V.origenes).map(([k, o]) => `<option value="${k}">${esc(o.nombre)}</option>`).join('');
$('ajustes').onsubmit = e => e.preventDefault();
$('ajustes').onchange = e => {
  const k = e.target.id, x = e.target.value;
  cambiar(s => { Object.assign(s, limpiar(V, { ...s, [k]: k === 'origen' ? x : k === 'placa' ? (x === '' ? null : +x) : x === '' ? (k === 'cabanas' ? 0 : s[k]) : +x })); });
};

// --- Compartir
const enlace = () => location.origin + location.pathname + '#p=' + codificar(E);
function prepararHoja() { $('whatsapp').href = 'https://wa.me/?text=' + encodeURIComponent(`${E.autor ? `Plan de ${E.autor} para` : 'Miren el plan para'} ${V.titulo}: ${enlace()}`); }
$('compartir').onclick = () => { $('autor').value = E.autor; $('direccion').value = E.direccion; prepararHoja(); $('hoja').showModal(); };
for (const k of ['autor', 'direccion']) $(k).oninput = e => { E[k] = e.target.value.trim(); guardar(CLAVE, E); prepararHoja(); };
$('hoja').onclose = pintar;
$('copiar').onclick = async () => {
  try { await navigator.clipboard.writeText(enlace()); $('copiar').textContent = 'Copiado'; }
  catch { prompt('Copien este enlace', enlace()); }
  setTimeout(() => { $('copiar').textContent = 'Copiar enlace'; }, 2500);
};

// --- Listas y cuenta regresiva
const hechos = guardado(CLAVE + ':listas') || {};
document.querySelectorAll('.lista input').forEach(c => { const k = c.nextElementSibling.textContent; c.checked = !!hechos[k]; c.onchange = () => { hechos[k] = c.checked; guardar(CLAVE + ':listas', hechos); }; });
const faltan = Math.ceil((new Date(V.inicio) - Date.now()) / 864e5);
$('cuenta').textContent = faltan > 1 ? `Faltan ${faltan} días` : faltan === 1 ? 'Salimos en un día' : '';

pintar(); abrirEnlace();
// Con una sola visita queda guardada para abrirla sin señal
if ('serviceWorker' in navigator && isSecureContext) navigator.serviceWorker.register('../sw.js').then(async () => {
  const propios = performance.getEntriesByType('resource').map(r => r.name).filter(u => u.startsWith(location.origin) && !u.endsWith('/sw.js'));
  await (await caches.open('guia-v1')).addAll([...new Set([location.origin + location.pathname, ...propios])]);
}).catch(() => { /* sin guardado la guía funciona igual con red */ });

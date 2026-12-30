// Lo que comparten las cuatro páginas de un viaje: el plan, deshacer, el enlace y el guardado.
import { $, guardado, guardar, recado, sinSenal } from './comun.js';
import { indice, estadoDePlan, codificar, decodificar, limpiar, momento } from './motor.js';

export const V = JSON.parse($('datos').textContent), L = indice(V), CLAVE = 'viaje:' + V.slug;
const AQUI = location.origin + location.pathname, CASA = new URL(document.body.dataset.casa, AQUI).href;
const PASOS = CLAVE + ':pasos';
const copia = x => JSON.parse(JSON.stringify(x));

export let E, historia;
let pintar = () => {};
function leer() {
  const previo = guardado(CLAVE);
  E = previo ? limpiar(V, previo) : estadoDePlan(V);
  // Los pasos para deshacer duran lo que dure la pestaña, aunque cambien de página
  historia = guardado(PASOS, 'sessionStorage') || [];
}
leer();
const guardarTodo = () => { guardar(CLAVE, E); guardar(PASOS, historia, 'sessionStorage'); };

export function cambiar(fn) {
  historia.push(copia(E)); if (historia.length > 50) historia.shift();
  fn(E); guardarTodo(); pintar();
}
export function deshacer() { if (historia.length) { E = limpiar(V, historia.pop()); guardarTodo(); pintar(); } }

function abrirEnlace() {
  // Direcciones de cuando todo vivía en una sola página
  if (/^#(lugares|presupuesto|antes)$/.test(location.hash)) return location.replace(CASA + location.hash.slice(1) + '/');
  const m = location.hash.match(/^#p=([\w-]+)$/);
  if (!m) return;
  const nuevo = decodificar(V, m[1]);
  history.replaceState(null, '', location.pathname);
  if (!nuevo) return recado('El enlace llegó incompleto. Pidan que lo envíen otra vez.');
  const tenia = guardado(CLAVE);
  nuevo.placa = E.placa;
  if (tenia) cambiar(() => { E = nuevo; }); else { E = nuevo; guardarTodo(); pintar(); }
  const texto = nuevo.autor ? `Este es el plan de ${nuevo.autor}.` : 'Abrieron un plan compartido.';
  if (tenia) recado(texto, 'Volver al mío', deshacer); else recado(texto);
}

// --- Compartir
const enlace = () => CASA + '#p=' + codificar(E);
function prepararHoja() { $('whatsapp').href = 'https://wa.me/?text=' + encodeURIComponent(`${E.autor ? `Plan de ${E.autor} para` : 'Miren el plan para'} ${V.titulo}: ${enlace()}`); }
$('compartir').onclick = () => { $('autor').value = E.autor; $('direccion').value = E.direccion; prepararHoja(); $('hoja').showModal(); };
for (const k of ['autor', 'direccion']) $(k).oninput = e => { E[k] = e.target.value.trim(); guardar(CLAVE, E); prepararHoja(); };
$('hoja').onclose = () => pintar();
$('copiar').onclick = async () => {
  try { await navigator.clipboard.writeText(enlace()); $('copiar').textContent = 'Copiado'; }
  catch { prompt('Copien este enlace', enlace()); }
  setTimeout(() => { $('copiar').textContent = 'Copiar enlace'; }, 2500);
};

// Cada página llama esto una vez con su función para pintarse.
export function arrancar(pintarPagina) {
  pintar = () => {
    const foco = document.activeElement?.id;
    pintarPagina();
    if (foco && document.activeElement?.id !== foco) $(foco)?.focus({ preventScroll: true });
  };
  const m = momento(V.inicio, V.dias.at(-1).fecha);
  $('cuenta').textContent = m.cuenta || m.nombre;
  pintar(); abrirEnlace();
  addEventListener('hashchange', abrirEnlace);
  // Al volver atrás o con otra pestaña abierta, el plan pudo cambiar
  const releer = () => { leer(); pintar(); };
  addEventListener('pageshow', e => { if (e.persisted) releer(); });
  addEventListener('storage', e => { if (e.key === CLAVE) releer(); });
  sinSenal(V.slug);
}

import { $, guardado, guardar, recado } from './comun.js';
import { CLAVE, arrancar } from './viaje.js';

// Casillas marcadas, por texto. Las de cada persona llevan delante el nombre de su lista.
const hechos = guardado(CLAVE + ':listas') || {};
const propios = { pend: [], mal: [] };
const previos = guardado(CLAVE + ':propios') || {};
for (const k of Object.keys(propios)) if (Array.isArray(previos[k])) propios[k] = previos[k].filter(x => typeof x === 'string').slice(0, 100);

function casilla(c, clave) {
  c.checked = !!hechos[clave];
  c.onchange = () => { if (c.checked) hechos[clave] = true; else delete hechos[clave]; guardar(CLAVE + ':listas', hechos); };
}
document.querySelectorAll('.lista input').forEach(c => casilla(c, c.nextElementSibling.textContent));

const nodo = (tipo, datos, ...hijos) => { const n = Object.assign(document.createElement(tipo), datos); n.append(...hijos); return n; };
function pintarPropios(lista) {
  const ul = $('l-' + lista);
  ul.querySelectorAll('.propio').forEach(x => x.remove());
  propios[lista].forEach((texto, i) => {
    const clave = `${lista}:${texto}`, c = nodo('input', { type: 'checkbox' });
    casilla(c, clave);
    const quitar = nodo('button', { type: 'button', textContent: 'Quitar', onclick: () => {
      const marcado = hechos[clave];
      propios[lista].splice(i, 1); delete hechos[clave]; guardarPropios(lista);
      $('n-' + lista).focus({ preventScroll: true });
      recado(`Quitaron “${texto}”.`, 'Deshacer', () => { propios[lista].splice(i, 0, texto); if (marcado) hechos[clave] = true; guardarPropios(lista); });
    } });
    quitar.setAttribute('aria-label', `Quitar ${texto}`);
    ul.append(nodo('li', { className: 'propio' }, nodo('label', {}, c, ' ', nodo('span', { textContent: texto })), quitar));
  });
}
function guardarPropios(lista) { guardar(CLAVE + ':propios', propios); guardar(CLAVE + ':listas', hechos); pintarPropios(lista); }

document.querySelectorAll('.sumar').forEach(f => {
  const lista = f.dataset.lista, campo = $('n-' + lista);
  pintarPropios(lista);
  f.onsubmit = e => {
    e.preventDefault();
    const texto = campo.value.trim().replace(/\s+/g, ' ');
    if (!texto) return campo.focus();
    const ya = [...$('l-' + lista).querySelectorAll('label span')].some(x => x.textContent.toLowerCase() === texto.toLowerCase());
    if (ya) return recado('Eso ya está en la lista.');
    if (propios[lista].length >= 100) return recado('La lista está llena. Quiten algo primero.');
    propios[lista].push(texto); guardarPropios(lista);
    campo.value = ''; campo.focus();
  };
});

arrancar(() => {});

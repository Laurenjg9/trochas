import { $, esc } from './comun.js';
import { pesos, presupuesto, limpiar } from './motor.js';
import { V, E, cambiar, arrancar } from './viaje.js';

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

$('origen').innerHTML = Object.entries(V.origenes).map(([k, o]) => `<option value="${k}">${esc(o.nombre)}</option>`).join('');
$('ajustes').onsubmit = e => e.preventDefault();
$('ajustes').onchange = e => {
  const k = e.target.id, x = e.target.value;
  cambiar(s => { Object.assign(s, limpiar(V, { ...s, [k]: k === 'origen' ? x : k === 'placa' ? (x === '' ? null : +x) : x === '' ? (k === 'cabanas' ? 0 : s[k]) : +x })); });
};

arrancar(pintarPresupuesto);

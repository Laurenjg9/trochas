// node --test tests/motor.test.mjs   (después de: python -m guia construir)
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import * as m from '../guia/estatico/motor.js';

const html = readFileSync(new URL('../sitio/villa-de-leyva-2027/index.html', import.meta.url), 'utf8');
const V = JSON.parse(html.match(/id="datos">(.*?)<\/script>/s)[1]);
const plan = id => m.estadoDePlan(V, id);

test('ningún plan sugerido llega a un sitio cerrado', () => {
  for (const p of V.planes) V.dias.forEach((d, i) => {
    const avisos = m.calcularDia(V, plan(p.id), i).eventos.filter(x => x.aviso).map(x => `${d.corto} ${x.lugar?.nombre || x.nombre}: ${x.aviso}`);
    assert.deepEqual(avisos, [], p.id);
  });
});
test('todos los planes traen los imperdibles', () => {
  const imp = V.lugares.filter(l => l.imperdible).map(l => l.id);
  assert.equal(imp.length, 7);
  for (const p of V.planes) { const ids = plan(p.id).dias.flatMap(d => d.paradas.map(x => x[0])); for (const i of imp) assert.ok(ids.includes(i), `${p.id}: ${i}`); }
});
test('el check-in no empieza antes de las 3 p. m.', () => {
  for (const p of V.planes) assert.ok(m.calcularDia(V, plan(p.id), 1).eventos.find(x => x.id === 'checkin').t >= 900);
});
test('avisa cuando el sitio está cerrado', () => {
  const e = plan('propuesto'); e.dias[4].paradas = [['casa-ricaurte', null]]; e.dias[4].hora = '10:00';
  assert.match(m.calcularDia(V, e, 4).eventos.find(x => x.id === 'casa-ricaurte').aviso, /cerrado/);
  e.dias[2].hora = '15:30'; e.dias[2].paradas = [['pozos-azules', null]];
  assert.match(m.calcularDia(V, e, 2).eventos.find(x => x.id === 'pozos-azules').aviso, /No alcanza.*4:00 p\. m\.$/);
  assert.equal(V.matriz.fosil.infiernito[2], 0); assert.equal(V.matriz['plaza-mayor'].acuna[2], 1);
});
test('pico y placa: viernes 1 a 5, regreso por la hora', () => {
  const aviso = (placa, i, hora) => { const e = plan('propuesto'); e.placa = placa; if (hora) e.dias[i].hora = hora; return m.calcularDia(V, e, i).eventos.some(x => /placa/.test(x.aviso || '')); };
  assert.equal(aviso(3, 1), true); assert.equal(aviso(7, 1), false);
  assert.equal(aviso(3, 4), false); assert.equal(aviso(3, 4, '09:30'), true); assert.equal(aviso(2, 4, '09:30'), false); assert.equal(aviso(2, 4, '13:00'), true);
});
test('presupuesto calculado a mano', () => {
  const e = plan('propuesto'); e.origen = 'armenia'; e.adultos = 3; e.ninos = 1;
  const p = m.presupuesto(V, e), v = Object.fromEntries(p.partes.map(x => [x.id, x.valor]));
  assert.equal(v.hospedaje, 754000 + 150000); assert.equal(v.perros, 2 * 20000 * 3);
  assert.equal(v.peajes, 2 * (30100 + 112200));
  // pozos 20, fósil 25/15, terracota sábado 43/25, infiernito 12, acuña 18
  assert.equal(v.entradas, 3 * (20 + 25 + 43 + 12 + 18) * 1000 + (20 + 15 + 25 + 12 + 18) * 1000);
  assert.ok(Math.abs(p.total - p.partes.reduce((s, x) => s + x.valor, 0)) < 1);
  assert.deepEqual(p.sinPrecio, ['Ecoparque Tierra de Colores']);
  e.dias[1].paradas.push(['casa-terracota', null]); e.dias[2].paradas = [];
  assert.equal(m.presupuesto(V, e).entradas.find(x => x[0] === 'Casa Terracota')[1], 3 * 40000 + 24000);
});
test('cabañas: el precio base cubre hasta 3 personas', () => {
  const caba = (adultos, cambios) => { const p = m.presupuesto(V, { ...plan('propuesto'), adultos, ...cambios }).partes; return ['hospedaje', 'perros'].map(k => p.find(x => x.id === k)?.valor); };
  assert.deepEqual(caba(2), [754000, 120000]); assert.deepEqual(caba(3), [754000, 120000]); assert.deepEqual(caba(5), [1054000, 120000]);
  assert.deepEqual(caba(5, { cabanas: 0, perros: 0 }), [0, undefined]);
});
test('un plan guardado antes del grupo real toma los datos nuevos', () => {
  const { cabanas, perros, ...viejo } = plan('completo');
  const x = m.limpiar(V, { ...viejo, origen: 'armenia', adultos: 4, nocheVilla: 0 });
  assert.deepEqual(x, plan('completo'));
  assert.equal(m.limpiar(V, { ...viejo, origen: 'cali', adultos: 6 }).origen, 'cali');
  const v1 = btoa(JSON.stringify([1, 'armenia', 4, 0, 1, 40, 90000, 70000, 0, '', '', viejo.dias.map(d => [d.hora, d.paradas])]));
  assert.deepEqual(m.decodificar(V, v1), plan('completo'));
});
test('el enlace conserva el plan y no lleva la placa', () => {
  const e = plan('completo'); e.autor = 'Tía Ñ'; e.placa = 4; e.dias[2].paradas[0][1] = 90;
  assert.deepEqual(m.decodificar(V, m.codificar(e)), { ...e, placa: null });
});
test('un enlace dañado o malicioso no rompe nada', () => {
  assert.equal(m.decodificar(V, 'basura'), null);
  const x = m.limpiar(V, { origen: '__proto__', adultos: 1e9, kmGalon: 0, dias: [{}, { hora: '<b>', paradas: [['constructor', 1], ['fosil', 1e9]] }] });
  assert.equal(x.origen, 'pereira'); assert.equal(x.adultos, 40); assert.equal(x.kmGalon, 5);
  assert.equal(x.dias[1].hora, '06:00'); assert.deepEqual(x.dias[1].paradas, [['fosil', 480]]);
});
test('estado del viaje y cuenta regresiva en hora de Colombia', () => {
  const m1 = ahora => { const { id, cuenta } = m.momento('2027-01-07T19:00:00-05:00', '2027-01-11', Date.parse(ahora)); return [id, cuenta]; };
  assert.deepEqual(m1('2026-12-29T23:30:00-05:00'), ['proximo', 'Faltan 9 días']);
  assert.deepEqual(m1('2027-01-06T08:00:00-05:00'), ['proximo', 'Falta un día']);
  assert.deepEqual(m1('2027-01-07T18:59:00-05:00'), ['proximo', 'Salimos hoy']);
  assert.deepEqual(m1('2027-01-07T19:00:00-05:00'), ['trocheando', '']);
  assert.deepEqual(m1('2027-01-11T23:59:00-05:00'), ['trocheando', '']);
  assert.deepEqual(m1('2027-01-12T00:00:00-05:00'), ['terminado', '']);
  assert.equal(m.van(3, 2), '3 personas y 2 perros'); assert.equal(m.van(1, 1), '1 persona y 1 perro'); assert.equal(m.van(4, 0), '4 personas');
});
test('cada archivo de la página se puede leer como módulo', () => {
  const carpeta = new URL('../guia/estatico/', import.meta.url);
  for (const f of readdirSync(carpeta).filter(x => x.endsWith('.js'))) {
    const r = spawnSync(process.execPath, ['--input-type=module', '--check'], { input: readFileSync(new URL(f, carpeta)), encoding: 'utf8' });
    assert.equal(r.status, 0, `${f}: ${r.stderr}`);
  }
});

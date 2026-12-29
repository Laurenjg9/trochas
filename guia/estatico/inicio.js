// Lista de viajes: estado, cuenta regresiva y archivados.
import { $, guardado, guardar, recado, sinSenal } from './comun.js';
import { momento, van } from './motor.js';

const CLAVE = 'trochas:archivados', fichas = [...document.querySelectorAll('.viaje')];
const lista = guardado(CLAVE);
let archivados = Array.isArray(lista) ? lista : [];

for (const f of fichas) {
  const { slug, inicio, fin } = f.dataset, m = momento(inicio, fin), e = guardado('viaje:' + slug);
  const estado = f.querySelector('.estado');
  estado.textContent = m.nombre; estado.classList.add(m.id);
  f.querySelector('.faltan').textContent = m.cuenta;
  // Si en este dispositivo cambiaron el grupo, se muestra ese
  if (e?.cabanas !== undefined && [e.adultos, e.ninos, e.perros].every(Number.isInteger)) f.querySelector('.van').textContent = van(e.adultos + e.ninos, e.perros);
  f.querySelector('.archivar').onclick = () => archivar(f, !archivados.includes(slug));
}

function archivar(f, si) {
  const { slug, titulo } = f.dataset;
  archivados = archivados.filter(x => x !== slug); if (si) archivados.push(slug);
  guardar(CLAVE, archivados); pintar();
  recado(si ? `${titulo} quedó en Archivados, solo en este dispositivo.` : `${titulo} volvió al inicio.`, 'Deshacer', () => archivar(f, !si));
}
function pintar() {
  const guardadas = $('archivados').querySelector('.viajes');
  for (const f of fichas) {
    const si = archivados.includes(f.dataset.slug);
    (si ? guardadas : $('viajes')).append(f);
    f.querySelector('.archivar').textContent = si ? 'Desarchivar viaje' : 'Archivar viaje';
  }
  const n = guardadas.children.length;
  $('archivados').hidden = !n; $('vacio').hidden = n < fichas.length;
  $('archivados').querySelector('summary').textContent = `Archivados (${n})`;
}
$('nueva').onclick = () => recado('Próximamente podrán crear una trocha desde aquí.');
pintar(); sinSenal();

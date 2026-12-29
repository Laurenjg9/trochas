// Piezas pequeñas que usan todas las páginas.
export const $ = id => document.getElementById(id);
export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const guardado = (k, donde = 'localStorage') => { try { return JSON.parse(window[donde].getItem(k)); } catch { return null; } };
export const guardar = (k, x, donde = 'localStorage') => { try { window[donde].setItem(k, JSON.stringify(x)); } catch { /* modo privado */ } };

let reloj;
export function recado(texto, boton, accion) {
  const r = $('recado');
  r.replaceChildren(Object.assign(document.createElement('span'), { textContent: texto }));
  if (boton) r.append(Object.assign(document.createElement('button'), { type: 'button', textContent: boton, onclick: () => { r.classList.remove('ver'); accion(); } }));
  r.classList.add('ver');
  clearTimeout(reloj); reloj = setTimeout(() => r.classList.remove('ver'), boton ? 12000 : 3500);
}

// Con una sola visita quedan guardados el inicio y las cuatro páginas del viaje, para abrirlos sin señal.
export function sinSenal(viaje) {
  if (!('serviceWorker' in navigator) || !isSecureContext) return;
  const raiz = new URL(document.body.dataset.raiz, location.origin + location.pathname).href;
  navigator.serviceWorker.register(raiz + 'sw.js').then(async () => {
    const clave = 'trochas:guardado:' + (viaje || '');
    if (guardado(clave, 'sessionStorage')) return;
    const lista = await (await fetch(raiz + 'archivos.json')).json();
    const urls = lista.filter(x => x === '' || x.startsWith('estatico/') || (viaje && x.startsWith(viaje + '/'))).map(x => raiz + x);
    const caja = await caches.open('guia-v1');
    await caja.addAll(urls);
    // Lo de versiones anteriores ya no hace falta
    for (const r of await caja.keys()) if (r.url.startsWith(raiz + 'estatico/') && !urls.includes(r.url)) await caja.delete(r);
    guardar(clave, true, 'sessionStorage');
  }).catch(() => { /* sin guardado la guía funciona igual con red */ });
}

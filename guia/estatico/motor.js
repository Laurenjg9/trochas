// Cálculos de la guía. Sin DOM, para poder probarlos con node --test.
export const aMin = h => { const [a, b] = h.split(':').map(Number); return a * 60 + b; };
export const hora = m => {
  const d = ((m % 1440) + 1440) % 1440, h = Math.floor(d / 60), r = Math.round(d % 60);
  return `${h % 12 || 12}:${String(r).padStart(2, '0')} ${h < 12 ? 'a. m.' : 'p. m.'}`;
};
export const duracion = m => m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}`;
export const pesos = n => '$' + Math.round(n).toLocaleString('es-CO').replace(/,/g, '.');

export const indice = v => Object.fromEntries([...v.lugares, ...v.comodines].map(x => [x.id, x]));

export function franjas(lugar, dia) {
  if (lugar.abre) return [[lugar.abre, '23:59']];
  const h = lugar.horario;
  if (!h) return null;
  return h.todos || (dia.festivo && h.fes) || h[dia.semana] || [];
}

export function estadoDePlan(v, id) {
  const p = v.planes.find(x => x.id === id) || v.planes[0], b = v.presupuesto;
  return {
    origen: Object.keys(v.origenes)[0], adultos: b.adultos, ninos: b.ninos, carros: b.carros, kmGalon: b.km_galon,
    comida: b.comida, nocheEscala: b.noche_ibague, nocheVilla: b.noche_villa, placa: null, autor: '', direccion: '',
    dias: v.dias.map(d => ({ hora: p.dias[d.id]?.hora || d.hora, paradas: (p.dias[d.id]?.paradas || []).map(i => Array.isArray(i) ? [...i] : [i, null]) })),
  };
}

function restriccion(v, dia, t, placa) {
  if (placa === null) return null;
  const r = (v.pico_placa?.[dia.id] || []).find(x => t >= aMin(x.desde) && t < aMin(x.hasta) && x.digitos.includes(placa));
  return r && `Pasan por Bogotá a las ${hora(t)} y la placa terminada en ${placa} no puede entrar entre ${hora(aMin(r.desde))} y ${hora(aMin(r.hasta))}`;
}

export function calcularDia(v, e, i) {
  const dia = v.dias[i], plan = e.dias[i], lugares = indice(v), M = v.matriz, ev = [];
  let t = aMin(plan.hora), km = 0;
  const o = v.origenes[e.origen];
  if (dia.tipo === 'salida') {
    ev.push({ tipo: 'salida', t, nombre: `Salida de ${o.nombre}` });
    ev.push({ tipo: 'tramo', min: o.horas * 60, km: o.km, desde: 'origen', hasta: 'escala' });
    t += o.horas * 60;
    ev.push({ tipo: 'llegada', t, nombre: `Llegada a ${v.ruta.escala.nombre}, a dormir` });
    return { eventos: ev, fin: t, km: o.km, avisos: 0 };
  }
  let pos = dia.tipo === 'ida' ? 'escala' : 'hospedaje';
  const mover = hasta => {
    if (hasta === pos) return;
    const [min, k, pie] = M[pos][hasta], largo = pos === 'escala' || hasta === 'escala';
    const aviso = largo ? restriccion(v, dia, t + M[pos].bogota[0], e.placa) : null;
    ev.push({ tipo: 'tramo', min, km: k, pie, desde: pos, hasta, aviso, bogota: largo ? t + M[pos].bogota[0] : null });
    t += min; if (!pie) km += k; pos = hasta;
  };
  ev.push({ tipo: 'salida', t, nombre: `Salida de ${dia.tipo === 'ida' ? v.ruta.escala.nombre : 'las cabañas'}` });
  plan.paradas.forEach(([id, propio], n) => {
    const l = lugares[id];
    mover(l.enHospedaje ? 'hospedaje' : l.punto ? id : pos);
    const min = propio || l.minutos, llega = t, fr = franjas(l, dia);
    let espera = 0, aviso = null;
    if (fr) {
      const cabe = fr.find(([a, c]) => Math.max(t, aMin(a)) + min <= aMin(c));
      if (cabe) { espera = Math.max(0, aMin(cabe[0]) - t); if (espera > 45) aviso = `Llegan ${duracion(espera)} antes de que abra.`; }
      else if (!fr.length) aviso = 'Este día está cerrado.';
      else if (t >= aMin(fr.at(-1)[1])) aviso = `Ya está cerrado, cierra a las ${hora(aMin(fr.at(-1)[1]))}`;
      else aviso = `No alcanza el tiempo, cierra a las ${hora(aMin(fr.find(f => t < aMin(f[1]))[1]))}`;
    }
    t += espera;
    ev.push({ tipo: 'parada', n, id, llega, t, min, espera, aviso, lugar: l, nodo: l.punto ? id : null });
    t += min;
  });
  if (dia.tipo === 'regreso') {
    mover('escala');
    ev.push({ tipo: 'tramo', min: o.horas * 60, km: o.km, desde: 'escala', hasta: 'origen' });
    t += o.horas * 60; km += o.km;
    ev.push({ tipo: 'llegada', t, nombre: `Llegada a ${o.nombre}` });
  } else {
    mover('hospedaje');
    ev.push({ tipo: 'llegada', t, nombre: 'De vuelta en las cabañas' });
  }
  if (t > 1440 && dia.tipo !== 'regreso') ev.at(-1).aviso = 'Terminan después de medianoche.';
  return { eventos: ev, fin: t, km, avisos: ev.filter(x => x.aviso).length };
}

export function precio(l, dia) { return dia?.temporada === 'semana' && l.precio_semana || l.precio; }

export function presupuesto(v, e) {
  const L = indice(v), b = v.presupuesto, o = v.origenes[e.origen], gente = e.adultos + e.ninos;
  let entradas = 0; const sinPrecio = [], detalle = [], vistos = new Set();
  e.dias.forEach((d, i) => d.paradas.forEach(([id]) => {
    const l = L[id];
    if (!('precio' in l) || vistos.has(id)) return;
    vistos.add(id);
    const p = precio(l, v.dias[i]);
    if (!p) return sinPrecio.push(l.nombre);
    const total = p[0] * e.adultos + p[1] * e.ninos;
    if (total) detalle.push([l.nombre, total]);
    entradas += total;
  }));
  const km = v.dias.reduce((s, _, i) => s + calcularDia(v, e, i).km, 0);
  const peajes = 2 * (o.peajes + v.ruta.peajes.reduce((s, p) => s + p.valor, 0)) * e.carros;
  const partes = [
    { id: 'hospedaje', nombre: 'Cabañas', valor: e.nocheVilla * b.noches_villa, nota: e.nocheVilla ? `${b.noches_villa} noches` : 'Falta el valor' },
    { id: 'escala', nombre: `Noche en ${v.ruta.escala.nombre}`, valor: e.nocheEscala * gente, nota: 'Estimado' },
    { id: 'comida', nombre: 'Comida', valor: e.comida * gente * b.dias_comida, nota: `${b.dias_comida} días` },
    { id: 'gasolina', nombre: 'Gasolina', valor: km / e.kmGalon * b.gasolina * e.carros, nota: `${Math.round(km)} km en total` },
    { id: 'peajes', nombre: 'Peajes', valor: peajes, nota: 'Ida y vuelta' },
    { id: 'entradas', nombre: 'Entradas', valor: entradas, nota: `${detalle.length} de pago` },
  ];
  const base = partes.reduce((s, p) => s + p.valor, 0);
  partes.push({ id: 'imprevistos', nombre: 'Imprevistos', valor: base * b.imprevistos, nota: `${b.imprevistos * 100} %` });
  const total = base * (1 + b.imprevistos);
  return { partes, total, persona: total / gente, entradas: detalle, sinPrecio, km };
}

// --- Enlace compartido. Va después del #, así que no llega a ningún servidor.
const limite = (n, a, b, def) => Number.isFinite(n = Number(n)) ? Math.min(b, Math.max(a, n)) : def;
const b64 = s => btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const deB64 = s => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)));

export const codificar = e => b64(JSON.stringify([1, e.origen, e.adultos, e.ninos, e.carros, e.kmGalon, e.comida, e.nocheEscala,
  e.nocheVilla, e.autor, e.direccion, e.dias.map(d => [d.hora, d.paradas.map(([i, m]) => m ? [i, m] : i)])]));

// Todo lo que llega de un enlace o del navegador se revisa antes de usarlo.
export function limpiar(v, x) {
  const base = estadoDePlan(v), L = indice(v), num = (k, a, b) => Math.round(limite(x[k], a, b, base[k]));
  return {
    origen: Object.hasOwn(v.origenes, x.origen) ? x.origen : base.origen,
    adultos: num('adultos', 1, 40), ninos: num('ninos', 0, 40), carros: num('carros', 1, 10), kmGalon: num('kmGalon', 5, 150),
    comida: num('comida', 0, 2e6), nocheEscala: num('nocheEscala', 0, 5e6), nocheVilla: num('nocheVilla', 0, 5e7),
    placa: Number.isInteger(x.placa) && x.placa >= 0 && x.placa <= 9 ? x.placa : null,
    autor: String(x.autor || '').slice(0, 40), direccion: String(x.direccion || '').slice(0, 120),
    dias: v.dias.map((d, i) => {
      const o = x.dias?.[i] || {};
      return {
        hora: /^([01]\d|2[0-3]):[0-5]\d$/.test(o.hora) ? o.hora : base.dias[i].hora,
        paradas: d.tipo === 'salida' || !Array.isArray(o.paradas) ? [] : o.paradas.slice(0, 20)
          .filter(p => Array.isArray(p) && Object.hasOwn(L, p[0])).map(([id, m]) => [id, m ? Math.round(limite(m, 15, 480, 60)) : null]),
      };
    }),
  };
}

export function decodificar(v, texto) {
  try {
    const [ver, origen, adultos, ninos, carros, kmGalon, comida, nocheEscala, nocheVilla, autor, direccion, dias] = JSON.parse(deB64(texto));
    if (ver !== 1) return null;
    return limpiar(v, { origen, adultos, ninos, carros, kmGalon, comida, nocheEscala, nocheVilla, autor, direccion,
      dias: dias.map(([hora, p]) => ({ hora, paradas: p.map(x => Array.isArray(x) ? x : [x, null]) })) });
  } catch { return null; }
}

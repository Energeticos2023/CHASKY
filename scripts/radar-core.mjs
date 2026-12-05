import { createHash } from 'node:crypto';

export const normalizar = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
export const fechaPeru = (ahora = new Date()) => new Intl.DateTimeFormat('en-CA', {timeZone:'America/Lima',year:'numeric',month:'2-digit',day:'2-digit'}).format(ahora);
export function fechaValida(fecha) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha || '')) return false;
  const d = new Date(fecha + 'T12:00:00Z');
  return !Number.isNaN(d.valueOf()) && d.toISOString().slice(0,10) === fecha;
}
export function urlSegura(url) {
  try { const u = new URL(url); return /^https?:$/.test(u.protocol) ? u.href : null; } catch { return null; }
}
export function clave(o) {
  const f = o.oficial || {};
  if (f.nomenclatura && !/^no /i.test(f.nomenclatura)) return normalizar(f.entidad + '|' + f.nomenclatura);
  return normalizar(f.entidad + '|' + o.titulo); // No truncar: dos lotes pueden compartir el comienzo.
}
export function idEstable(texto) { return createHash('sha256').update(texto).digest('hex').slice(0,20); }
export function generarIndice(data) {
  const registros = (data.oportunidades || []).map(o => {
    const f = o.oficial || {};
    return {id:o.id,titulo:o.titulo,objeto:(o.analisis?.rubros || []).join(' ') + ' ' + (o.analisis?.detalle || ''),
      entidad:f.entidad,tipo:f.tipo,region:f.region || 'Áncash',provincia:f.provincia || '',distrito:f.distrito || '',
      cierra:f.cierra,hora:f.hora,fuente:f.fuente,url:urlSegura(f.fuente_url),sector:f.sector || 'publico',
      verificacion:o.verificacion || 'pendiente',convocada:f.publicado || null};
  }).filter(r => r.url);
  return {generado:data.actualizado,total:registros.length,nota:'Generado desde oportunidades.json; detección no equivale a cumplimiento.',registros};
}

// Mantener por fuente los resultados previos que una falla parcial impidió volver a comprobar.
export function combinar(previo, nuevos, diagnosticos, hoy) {
  const correctas = new Set(diagnosticos.filter(d => d.estado === 'ok').map(d => d.id));
  const fechaLimite = new Date(hoy + 'T12:00:00Z'); fechaLimite.setUTCDate(fechaLimite.getUTCDate()-14);
  const limitePistas = fechaLimite.toISOString().slice(0,10);
  const conservados = (previo.oportunidades || []).filter(o => {
    const vigente = fechaValida(o.oficial?.cierra) ? o.oficial.cierra >= hoy :
      o.es_pista && (o.oficial?.detectado || '') >= limitePistas;
    return vigente && !correctas.has(o.fuente_id);
  }).map(o => ({...o,estado_dato:'conservado_sin_revalidar'}));
  const porClave = new Map();
  for (const o of [...conservados,...nuevos]) {
    if (!urlSegura(o.oficial?.fuente_url)) continue;
    if (o.oficial.cierra && (!fechaValida(o.oficial.cierra) || o.oficial.cierra < hoy)) continue;
    if (!o.oficial.cierra && !o.es_pista) continue;
    const k = clave(o), anterior = porClave.get(k);
    if (anterior?.verificacion === 'oficial' && o.verificacion !== 'oficial') continue;
    porClave.set(k,o);
  }
  const oportunidades = [...porClave.values()].sort((a,b) => (a.oficial.cierra || '9999').localeCompare(b.oficial.cierra || '9999'));
  const exito = correctas.size > 0;
  return {...previo,actualizado:exito ? hoy : previo.actualizado,oportunidades,
    diagnostico:{fecha:hoy,fuentes:diagnosticos,publicado:exito,total:oportunidades.length,
      fuentes_caidas:diagnosticos.filter(d => d.estado === 'FALLÓ').length,
      conservadas:oportunidades.filter(o => o.estado_dato === 'conservado_sin_revalidar').length,
      limitaciones:['Una detección requiere confirmar vigencia y requisitos en el comprador.','Las pistas web no tienen cierre confirmado y se conservan hasta 14 días.']}};
}

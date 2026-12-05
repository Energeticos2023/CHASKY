import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {JSDOM} from 'jsdom';

test('la aplicación arranca, sincroniza tarjetas e índice y prepara una ficha',async()=>{
  const html=await readFile(new URL('../index.html',import.meta.url),'utf8');
  const dom=new JSDOM(html,{runScripts:'outside-only',url:'https://example.org/chaski/'});
  const w=dom.window;
  w.matchMedia=()=>({matches:false});w.scrollTo=()=>{};
  const data=JSON.parse(await readFile(new URL('../oportunidades.json',import.meta.url),'utf8'));
  // Permitir que la carga asíncrona llegue después de instalar el panel nuevo.
  w.fetch=async()=>({ok:true,json:async()=>data});
  w.eval(await readFile(new URL('../search-core.js',import.meta.url),'utf8'));
  for(const script of w.document.querySelectorAll('script:not([src])'))w.eval(script.textContent);
  w.eval(await readFile(new URL('../radar-ui.js',import.meta.url),'utf8'));
  await new Promise(r=>setTimeout(r,10));
  assert.equal(w.INDICE.total,data.oportunidades.length);
  assert.ok(w.document.getElementById('radarEstado'));
  const muestra={id:'test',titulo:'Servicio eléctrico solar',oficial:{entidad:'Cliente privado',tipo:'Servicio',sector:'privado',region:'Arequipa',provincia:'Arequipa',distrito:'Arequipa',cierra:null,nomenclatura:'No publicada',fuente:'Prueba',fuente_url:'https://example.org/aviso'},es_pista:true,analisis:{rubros:[],detalle:'Por verificar'},porverificar:[],encaje:{}};
  w.aplicar({...data,actualizado:w.ChaskiSearch.hoy(),oportunidades:[muestra]},'web');
  w.B.region='Arequipa';w.B.prov='';w.B.dist='';w.B.ambito='privado';w.B.ventana='';w.B.rubro=null;
  w.pintarBuscador();w.document.getElementById('bTexto').value='eléctrico';w.pintarMotor();
  assert.match(w.document.getElementById('mResult').textContent,/Servicio eléctrico solar/);
  assert.match(w.document.getElementById('mResult').textContent,/cierre pendiente/);
  let descargado=false;w.URL.createObjectURL=()=> 'blob:prueba';w.URL.revokeObjectURL=()=>{};w.HTMLAnchorElement.prototype.click=function(){descargado=this.download==='CHASKI-ficha-test.json';};
  w.document.querySelector('[data-ficha]').click();assert.equal(descargado,true);
  w.B.ambito='publico';w.pintarMotor();assert.match(w.document.getElementById('mResult').textContent,/0 resultados/);
  dom.window.close();
});

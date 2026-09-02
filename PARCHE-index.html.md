# CHASKI — Parche para `index.html`

Añade una pestaña **Apps** con accesos a YACUSOL, TecGo y CNEP, y activa la
instalación real en Android.

Son **cuatro bloques**. Cada uno dice exactamente dónde va.
No borres nada de lo que ya tienes: todo es agregado.

---

## Antes de empezar — por qué no se instalaba

Tu `index.html` ya tiene `<link rel="manifest">`, `theme-color` y `apple-touch-icon`.
Lo que falta es el **service worker**: Chrome en Android exige manifest *más* un
service worker con manejador de `fetch` para ofrecer «Instalar app». Sin él, el
usuario solo consigue un acceso directo, no una app instalada.

Por eso el paquete trae `sw.js`. Súbelo a la raíz del repo junto con los demás.

---

## BLOQUE 1 — CSS

Pega esto **justo antes de la etiqueta `</style>`** que cierra tus estilos.

Usa tus mismas variables (`--card`, `--line`, `--acc`…), así que hereda tu paleta.
Todas las clases llevan prefijo `ap-` para no chocar con nada tuyo.

```css
/* ── PESTAÑA APPS ─────────────────────────────────────────── */
.ap-intro{color:var(--tx3);font-size:13px;line-height:1.65;margin:2px 0 16px}

.ap{
  display:block;background:var(--card);border:1px solid var(--line);
  border-left:4px solid var(--acc);border-radius:12px;
  padding:14px 15px;margin-bottom:11px;text-decoration:none;color:inherit;
  transition:border-color .15s,transform .08s;
}
.ap:active{transform:scale(.985)}
.ap-yac{border-left-color:var(--acc3)}
.ap-tec{border-left-color:var(--info)}
.ap-cne{border-left-color:var(--pur)}

.ap-top{display:flex;align-items:center;gap:10px}
.ap-ico{font-size:20px;line-height:1;flex-shrink:0}
.ap-name{font-size:15.5px;font-weight:700;color:var(--tx);flex:1}
.ap-go{color:var(--acc);font-size:19px;line-height:1;flex-shrink:0}
.ap-yac .ap-go{color:var(--acc3)}
.ap-tec .ap-go{color:var(--info)}
.ap-cne .ap-go{color:var(--pur)}
.ap-desc{font-size:13px;color:var(--tx2);line-height:1.6;margin-top:6px}
.ap-url{font-size:11px;color:var(--tx3);margin-top:6px;word-break:break-all}

/* Instalación */
.ap-inst{
  background:var(--card2);border:1px solid var(--line);
  border-radius:12px;padding:15px 16px;margin-bottom:18px;
}
.ap-inst h4{font-size:14.5px;color:var(--acc);margin:0 0 8px;font-weight:700}
.ap-inst p{font-size:13px;color:var(--tx2);line-height:1.65;margin:0 0 10px}
.ap-inst b{color:var(--tx)}
#ap-btn{
  display:none;width:100%;background:var(--acc);color:#0e1116;
  border:none;border-radius:9px;padding:13px;font-size:14.5px;font-weight:700;
  font-family:inherit;cursor:pointer;
}
#ap-btn:active{opacity:.85}
#ap-ios{display:none;font-size:13px;color:var(--tx2);line-height:1.7}
#ap-ok{display:none;font-size:13px;color:var(--ok);font-weight:600}
```

---

## BLOQUE 2 — Botón en la barra de navegación

Busca tu bloque `<nav>`. Se ve así:

```html
<nav>
  <button class="on" data-p="p1"><span class="i">📡</span>Vigentes</button>
  <button data-p="p5"><span class="i">🏜️</span>Desiertas</button>
  <button data-p="p2"><span class="i">🎯</span>Jugadas</button>
  <button data-p="p3"><span class="i">🔍</span>Buscar</button>
  <button data-p="p4"><span class="i">⚙️</span>Más</button>
</nav>
```

Agrega **una línea antes de `</nav>`**, después del botón «Más»:

```html
  <button data-p="p6"><span class="i">🧭</span>Apps</button>
```

Queda con seis pestañas. Sigue el mismo patrón `data-p` / `#p6` que ya usas,
así que tu manejador de pestañas debería tomarlo sin tocar nada más.

---

## BLOQUE 3 — El panel

Pega esto **justo antes de `<footer>`**, es decir después de que cierre el
último panel (`#p4`).

```html
<section id="p6" class="panel">

  <div class="ap-inst">
    <h4>📲 Instalar CHASKI en este celular</h4>
    <p>Se instala como app: ícono propio, pantalla completa y abre aunque no
    haya señal. Los datos siguen siendo tuyos, guardados en este teléfono.</p>
    <button id="ap-btn">Instalar CHASKI ahora</button>
    <div id="ap-ios">
      <b>En iPhone:</b> toca <b>Compartir</b> (el cuadrito con la flecha hacia
      arriba) y luego <b>Agregar a pantalla de inicio</b>.<br><br>
      <b>En Android:</b> menú <b>⋮</b> arriba a la derecha →
      <b>Instalar aplicación</b> o <b>Agregar a pantalla de inicio</b>.
    </div>
    <div id="ap-ok">✅ Ya está instalada. Estás usando la app.</div>
  </div>

  <div class="ap-intro">
    Las otras herramientas de ENERGÉTICOS. Se abren en el navegador y cada una
    se puede instalar por separado en el celular.
  </div>

  <a class="ap ap-yac" href="https://energeticos2023.github.io/Yacusol-app/"
     target="_blank" rel="noopener">
    <div class="ap-top">
      <span class="ap-ico">☀️</span>
      <span class="ap-name">YACUSOL</span>
      <span class="ap-go">›</span>
    </div>
    <div class="ap-desc">Catálogo oficial de termas solares y accesorios.
    Los seis modelos de 120 a 400 litros, fichas técnicas y los cinco
    componentes adicionales. Para mostrar en la visita de venta.</div>
    <div class="ap-url">energeticos2023.github.io/Yacusol-app</div>
  </a>

  <a class="ap ap-tec" href="https://energeticos2023.github.io/TecGo/"
     target="_blank" rel="noopener">
    <div class="ap-top">
      <span class="ap-ico">🔧</span>
      <span class="ap-name">TecGo</span>
      <span class="ap-go">›</span>
    </div>
    <div class="ap-desc">Asistencia técnica eléctrica, gasfitería y solar en
    Huaraz e Independencia. Diagnóstico guiado por síntoma, historial de
    servicios, certificados y emergencias 24 horas.</div>
    <div class="ap-url">energeticos2023.github.io/TecGo</div>
  </a>

  <a class="ap ap-cne" href="https://energeticos2023.github.io/cneperu/"
     target="_blank" rel="noopener">
    <div class="ap-top">
      <span class="ap-ico">⚡</span>
      <span class="ap-name">CNEP · Alianza ENERGÉTICOS</span>
      <span class="ap-go">›</span>
    </div>
    <div class="ap-desc">Red nacional de técnicos electricistas. Conecta
    convocatorias de obras y servicios eléctricos por región y especialidad
    con el talento técnico disponible.</div>
    <div class="ap-url">energeticos2023.github.io/cneperu</div>
  </a>

</section>
```

> Si tus paneles no usan `class="panel"`, copia la clase que usen `#p1` a `#p5`
> y ponla igual en `#p6`. Es lo único que hay que hacer calzar.

---

## BLOQUE 4 — JavaScript

Pega esto **antes de `</script>`** en tu bloque de script principal
(o antes de `</body>` dentro de un `<script>` nuevo, da igual).

```javascript
/* ── Service worker: sin esto Android no ofrece instalar ── */
if('serviceWorker' in navigator){
  window.addEventListener('load',function(){
    navigator.serviceWorker.register('sw.js').catch(function(){});
  });
}

/* ── Botón de instalar ── */
(function(){
  var prompt=null;
  var btn=document.getElementById('ap-btn');
  var ios=document.getElementById('ap-ios');
  var ok=document.getElementById('ap-ok');
  if(!btn) return;

  var instalada = window.matchMedia('(display-mode: standalone)').matches
                  || window.navigator.standalone === true;

  if(instalada){ ok.style.display='block'; return; }

  ios.style.display='block';   /* instrucciones por defecto */

  window.addEventListener('beforeinstallprompt',function(e){
    e.preventDefault();
    prompt=e;
    btn.style.display='block';
    ios.style.display='none';  /* hay botón real, sobran las instrucciones */
  });

  btn.addEventListener('click',function(){
    if(!prompt) return;
    prompt.prompt();
    prompt.userChoice.then(function(){
      prompt=null;
      btn.style.display='none';
    });
  });

  window.addEventListener('appinstalled',function(){
    btn.style.display='none';
    ios.style.display='none';
    ok.style.display='block';
  });
})();
```

---

## Archivos a subir al repo `CHASKY`

| Archivo | Acción |
|---|---|
| `sw.js` | **Nuevo** — es lo que faltaba para instalar |
| `manifest.json` | Reemplazar |
| `oportunidades.json` | Reemplazar (datos del 02/09) |
| `index.html` | Aplicar los 4 bloques |

---

## Cómo comprobar que funciona

1. Abre la URL en **Chrome de Android**, espera unos segundos.
2. Ve a la pestaña **Apps**: debe aparecer el botón naranja «Instalar CHASKI ahora».
   Si en su lugar ves las instrucciones de texto, el service worker todavía no
   se registró — recarga y espera.
3. Menú **⋮** debe mostrar **Instalar aplicación** (no «Agregar a pantalla de inicio»).
4. En iPhone no hay botón: Safari nunca lo ofrece. Ahí valen las instrucciones,
   que ya salen solas.

---

## ⚠️ Cada vez que publiques cambios

Abre `sw.js` y cambia la fecha de la línea 12:

```javascript
const CACHE = 'chaski-2026-09-02';   // ← súbele la fecha
```

Si no la cambias, los celulares que ya tienen la app **seguirán mostrando la
versión vieja**, incluido el `oportunidades.json` anterior. Es el error más
común al actualizar una PWA.

---

## Dos notas

**No metí las tres apps como `shortcuts` del manifest.** Habría sido elegante
—atajos al mantener pulsado el ícono— pero los `shortcuts` deben estar dentro
del `scope` del manifest, y las otras tres viven en rutas hermanas de
`energeticos2023.github.io`. Para incluirlas habría que abrir el `scope` a `/`,
y eso haría que CHASKI se apropie del alcance de las otras tres PWA del mismo
dominio. No vale la pena: los botones cumplen igual.

**Puede que te quede duplicado el texto de instalación.** Tu pestaña «Más» ya
tenía un bloque «Instalar CHASKI en este celular» estático. El nuevo es
dinámico: detecta si ya está instalada y ofrece el botón real cuando Android
lo permite. Si quieres, borra el viejo de «Más».

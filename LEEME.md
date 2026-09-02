# CHASKI — Paquete de actualización

**02/09/2026** · RyC Contratistas Generales SAC · YACUSOL
Repo: `energeticos2023/CHASKY`

---

## Contenido

| Archivo | Qué hacer | Estado |
|---|---|---|
| `oportunidades.json` | **Reemplazar** el del repo | ✅ Completo, listo |
| `manifest.json` | **Reemplazar** el del repo | ✅ Completo, listo |
| `sw.js` | **Subir** — no existe en tu repo | ✅ Completo, listo |
| `PARCHE-index.html.md` | Instrucciones para editar tu `index.html` | ⚠️ Requiere pegar 4 bloques |

**Tres de los cuatro archivos se suben tal cual y ya funcionan.**
El único que pide trabajo manual es `index.html`, y ahí está el motivo abajo.

---

## Por qué `index.html` no viene en el ZIP

No pude leer tu `index.html` real. La herramienta con la que consulto páginas web
convierte el HTML a texto antes de devolvérmelo, así que **el código fuente
original se pierde por el camino**. Puedo preguntarle cosas al archivo —y por eso
sé que tienes `manifest` pero no service worker, que tus paneles son `#p1` a `#p5`
y cuáles son tus variables CSS— pero no puedo recuperarlo carácter por carácter.

Si te entregara un `index.html` reconstruido de memoria, se vería bien y estaría
mal: perderías el puntaje de encaje, las favoritas, las notas locales y el
import/export. Y no lo notarías hasta después de publicarlo.

**La salida rápida:** súbeme tu `index.html` por el chat. Te devuelvo el ZIP
completo, con los cuatro archivos listos para arrastrar al repo, en un par de
minutos. Sin que toques una línea de código.

---

## Si prefieres hacerlo tú ahora mismo

1. Sube `oportunidades.json`, `manifest.json` y `sw.js` a la raíz del repo.
2. Abre `PARCHE-index.html.md` y pega los 4 bloques en tu `index.html`.
   Cada bloque dice exactamente dónde va. Todo es agregado: no borras nada.
3. Publica y espera un par de minutos a que GitHub Pages reconstruya.

---

## Lo que cambia

**Pestaña Apps nueva** con accesos a YACUSOL, TecGo y CNEP, más el botón de
instalación.

**La app por fin se instala de verdad en Android.** Tenías `manifest.json` pero
ningún service worker registrado, y Chrome exige las dos cosas para ofrecer
«Instalar aplicación». Sin `sw.js` el usuario solo conseguía un acceso directo.

**Datos al día.** El `oportunidades.json` del repo era del **18/08** — quince
días. Sus seis oportunidades ya cerraron todas. El nuevo trae 14 vigentes
verificadas, con la misma estructura y los mismos siete factores de encaje.

---

## ⚠️ Regla permanente para futuras publicaciones

Cada vez que subas cambios, abre `sw.js` y súbele la fecha de la línea 12:

```javascript
const CACHE = 'chaski-2026-09-02';   // ← cámbiala
```

Si no lo haces, los celulares que ya tienen la app instalada **seguirán
mostrando la versión vieja**, incluido el `oportunidades.json` anterior.
Es el error más común al actualizar una PWA, y te va a morder justo el día
que el dato sea urgente.

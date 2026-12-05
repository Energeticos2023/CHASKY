# ⚡ CHASKI

La mejora del radar, su configuración y los pasos de activación se describen en [RADAR.md](RADAR.md).

**El que trae la noticia primero.**

Radar de oportunidades de negocio en electricidad, energía solar, pozos a tierra y mantenimiento para el Callejón de Huaylas, Áncash.

RyC Contratistas Generales · YACUSOL — Ing. Rafael Zeña, Ingeniero Mecánico Electricista.

---

## Cómo publicarlo (una sola vez)

1. En GitHub, crea un repositorio **público** llamado `chaski`.
2. Entra al repositorio y haz clic en **Add file → Upload files**.
3. Arrastra **todos** los archivos de esta carpeta (no la carpeta, los archivos sueltos).
4. Abajo pulsa **Commit changes**.
5. Ve a **Settings → Pages**.
6. En *Source* elige **Deploy from a branch**, rama **main**, carpeta **/ (root)**. Guarda.
7. Espera 1–2 minutos. Tu dirección será:

```
https://TU-USUARIO.github.io/chaski/
```

## Cómo instalarlo en el celular

Abre esa dirección en el celular.

- **Android (Chrome):** menú ⋮ → *Instalar aplicación*.
- **iPhone (Safari):** botón compartir ⬆️ → *Añadir a pantalla de inicio*.

Queda el ícono en la pantalla de inicio y abre a pantalla completa, sin barra de navegador. Funciona también sin señal.

## Sobre el nombre

La marca visible es **CHASKI** (con i). Si tu repositorio se llama `CHASKY`, la dirección quedará con y.
Para unificarlo: **Settings → Repository name → cambiar a `chaski` → Rename**. GitHub redirige la dirección antigua sola.

## Archivos

| Archivo | Para qué sirve |
|---|---|
| `index.html` | La app |
| `manifest.json` | Nombre, ícono y colores al instalarla |
| `sw.js` | Hace que abra al instante y funcione sin internet |
| `icon-192.png`, `icon-512.png`, `icon-maskable-512.png` | Íconos de Android |
| `apple-touch-icon.png` | Ícono de iPhone |
| `favicon.png` | Ícono de la pestaña |

## Qué trae

- **📡 Vigentes** — oportunidades verificadas, con dato oficial, análisis y puntuación de encaje.
- **🏜️ Desiertas** — procesos que nadie ganó y se vuelven a convocar.
- **🎯 Jugadas** — acciones comerciales que no caducan.
- **🔍 Buscar** — **motor propio**: busca dentro de la app sobre un índice de procesos verificados, con relevancia, frase exacta, exclusiones y filtros. Debajo, motor de búsqueda: selector en cascada **región → provincia → distrito** sobre los 1 874 distritos del Perú, 57 rubros, 27 fuentes, sector público y privado, ventana de tiempo, exclusiones y búsquedas guardadas.
- **⚙️ Más** — instalación, seguimiento, fuentes y método.

## Cómo actualizarlo

Para refrescar la lista, edita **`oportunidades.json`** desde GitHub (lápiz ✏️), pega la versión nueva y confirma. La app calcula sola los días restantes y oculta lo vencido.

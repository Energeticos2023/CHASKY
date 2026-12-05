# El motor de CHASKI

> Documento histórico de septiembre de 2026. La configuración y límites actuales se describen en [RADAR.md](RADAR.md). Los resultados históricos siguientes no prueban cobertura ni funcionamiento actuales.

Lo que hace que la app deje de depender de que alguien le mande archivos.

---

## Qué hace

Todos los días a las **6:00 de la mañana, hora de Perú**, GitHub ejecuta un
programa en sus propios servidores que:

1. Lee las contrataciones menores del OECE, el registro de Áncash y PerúContrata
2. Abre la ficha de cada candidato de Áncash
3. Descarta lo vencido
4. Puntúa el encaje con tus siete factores
5. Reescribe `oportunidades.json` y lo sube solo al repo

Tú no haces nada. Abres la app y los datos son de esa mañana.

**Es gratis.** GitHub Actions no cobra en repositorios públicos.

---

## Por qué esto y no una búsqueda dentro de la app

Una app en GitHub Pages es HTML estático. Cuando intenta leer `seace.gob.pe`
desde el celular, el navegador bloquea la petición: esos servidores no autorizan
accesos desde otro dominio. Es la política CORS y no se programa alrededor de
ella.

Un servidor sí puede. GitHub Actions **es** ese servidor, y ya lo tienes.

---

## Instalación

Copia estas dos rutas al repo, respetando las carpetas:

```
.github/workflows/radar.yml
scripts/radar.mjs
```

Luego, una sola vez:

1. En el repo → pestaña **Settings** → **Actions** → **General**
2. Abajo, en *Workflow permissions*, marca **Read and write permissions**
3. Guarda

Sin ese permiso el motor corre pero no puede subir el resultado.

### Pruébalo a mano antes de confiar en él

1. Pestaña **Actions** → **Radar CHASKI** → botón **Run workflow**
2. Espera dos o tres minutos y abre el registro de ejecución
3. Al final verás una tabla con lo que devolvió cada fuente

Si una fuente dice `FALLÓ`, ya sabes cuál y por qué.

---

## La salvaguarda que más importa

**Si el barrido no encuentra nada, no borra lo que había.** Conserva el archivo
anterior intacto y lo anota en el bloque `diagnostico`, con `publicado: false`.

Un archivo vacío es peor que uno viejo: uno viejo se nota, uno vacío parece que
no hay oportunidades.

---

## Lo que el motor NO puede hacer

Te lo digo ahora y no cuando falle.

**No trae la hora de cierre, solo la fecha.** La hora vive en otra parte de la
ficha y no logré extraerla de forma confiable. Preferí dejarla vacía antes que
arriesgar una hora equivocada — una hora mal te haría llegar tarde creyendo que
vas a tiempo. Por eso cada oportunidad trae de primero el recordatorio de abrir
la ficha y mirarla. Es el único paso manual que queda, y son diez segundos.

**Contraloría, INFOBRAS, transparencia.gob.pe y el portal de la DIRESA** cortan
el acceso automático. Siguen siendo visita manual con navegador.

**La venta directa no está en ningún portal.** Casa Gantu, Norcobre, un hotel
nuevo en Caraz: eso sale de prensa local y de tu teléfono. Ningún motor lo trae.

**Habrá días de cero.** No por falla: en Áncash hay semanas sin un solo proceso
eléctrico. El motor lo dirá con esa franqueza en vez de rellenar la pantalla.

---

## Prueba real del 02/09/2026

El motor se ejecutó contra las fuentes en vivo. Resultado:

| Fuente | Estado | Rindió |
|---|---|---|
| Contrataciones menores ≤ 8 UIT | ok | 100 fichas leídas, 12 de Áncash |
| PerúLicitaciones — Áncash | ok | 79 filas, 70 vigentes |
| PerúContrata — Áncash | ok | 2 vigentes |

**56 oportunidades** tras descartar vencidas y las de puntaje bajo.

Y la comprobación que importaba: puso el **pozo a tierra de la DIRESA en primer
lugar, con 81 puntos**, con los otros tres procesos de la misma entidad detrás.
Es exactamente el mismo orden al que llegué leyendo a mano, pero solo.

---

## Cómo ajustarlo

Casi todo lo que querrás cambiar está en un solo lugar: la constante
`VOCABULARIO`, al inicio de `scripts/radar.mjs`.

Cada grupo son sinónimos reales del oficio, con un peso. Si una palabra nueva
aparece en un objeto y el motor no la pilló, agrégala al grupo que corresponda.
Ese vocabulario es el activo del sistema: el pozo a tierra del 1 de setiembre no
decía «instalaciones eléctricas», decía «mantenimiento del laboratorio de
referencia». Y el objeto solar era «refrigeradora de vacunas solar horizontal».

El umbral está en 45 puntos. Súbelo si te llega ruido, bájalo si sientes que se
está perdiendo cosas.

Para cambiar la hora del barrido, edita el `cron` en `radar.yml`. Va en UTC:
`0 11 * * *` son las 6:00 de Perú.

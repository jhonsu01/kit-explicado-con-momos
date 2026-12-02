# Guía completa: videos «explicado con momos»

Esta guía explica, paso a paso, cómo producir un video explicativo animado con muñequitos («momos»), como los del canal de @jhonsu777: un tema investigado con fuentes, un guion, una animación sincronizada con cada frase, música, miniaturas y **tu propia voz**.

No necesitas saber animar. Sí necesitas paciencia para revisar, porque la calidad sale de revisar.

> Si usas un agente de IA (Claude Code, Codex, Gemini CLI…), dile: **«Lee AGENTS.md e instala el kit»**. El agente revisará tu equipo, instalará lo que falte y te guiará con esta misma guía.

---

## Índice

1. [Cómo es el formato](#1-cómo-es-el-formato)
2. [Qué necesitas](#2-qué-necesitas)
3. [Instalar](#3-instalar)
4. [Prueba rápida con el demo](#4-prueba-rápida-con-el-demo)
5. [Producir un episodio, paso a paso](#5-producir-un-episodio-paso-a-paso)
6. [Escribir las escenas](#6-escribir-las-escenas)
7. [Grabar tu voz y montar el final](#7-grabar-tu-voz-y-montar-el-final)
8. [Publicar en YouTube](#8-publicar-en-youtube)
9. [Problemas comunes](#9-problemas-comunes)
10. [Licencias](#10-licencias)

---

## 1. Cómo es el formato

| Elemento | Cómo lo hacemos |
| --- | --- |
| Duración | Entre **8:01 y 12:00** (desde 8 minutos YouTube permite anuncios a mitad del video). Un guion de **1.250 a 1.350 palabras** da unos 8:10 a 8:50. |
| Imagen | Horizontal 1920 × 1080, 30 fps, fondo de papel cuadriculado, personajes de palitos con caras exageradas. |
| Estructura | 10 escenas: gancho, contexto, datos, la «letra pequeña» (lo que no está comprobado), qué hacer, resumen y una pregunta para los comentarios. |
| Voz | **La tuya.** La voz sintética es solo una guía para ensayar con el teleprompter. Las voces de IA suelen rendir peor y, en español, la voz guía tiene licencia no comercial. |
| Datos | Cada dato del guion lleva una etiqueta `[F1]`, `[F2]`… que apunta a su fuente. Las fuentes se publican en un repositorio público para que cualquiera las verifique. |
| Marca de agua | Tu @ aparece en un sitio al azar cada 5 a 10 segundos. Dificulta que otros resuban tu video como si fuera suyo. |
| Miniaturas | Dos versiones (A y B) para la prueba A/B de YouTube: cara exagerada (ojos grandes y boca en «O»), letrero de 2 a 5 palabras. |

### Cómo elegir tema

1. Busca el tema en YouTube. **Si ya existe un video animado o «explicado con…» sobre ese mismo enfoque, aunque tenga pocas vistas, cambia de enfoque o de tema**: YouTube tiende a tratarlo como repetido.
2. Prefiere hechos **concretos y recientes** (un estudio nuevo, un lanzamiento, un hallazgo) sobre temas genéricos que ya están saturados.
3. Revisa que haya **demanda**: videos cercanos al tema con muchas vistas.
4. Antes de escribir, reúne las fuentes. Si un dato no se puede verificar, **no va**, o va dicho como «según X, sin verificar».

---

## 2. Qué necesitas

| Programa | Para qué | Cómo conseguirlo |
| --- | --- | --- |
| **Node.js 20+** | Dibuja y renderiza las escenas | nodejs.org · Windows: `winget install OpenJS.NodeJS.LTS` |
| **Python 3.11+** | Voz, línea de tiempo, mezcla | python.org · Windows: `winget install Python.Python.3.12` |
| **ffmpeg** | Codifica el video y el audio | Windows: `winget install Gyan.FFmpeg` · Mac: `brew install ffmpeg` · Linux: `sudo apt install ffmpeg` |
| **Docker Desktop** | Corre la voz guía aislada, sin instalar nada raro en tu equipo | docker.com · Windows: `winget install Docker.DockerDesktop` |
| **Cuenta de Hugging Face** | Descarga del modelo de voz en español | huggingface.co: acepta los términos de `gradium/phonon-40m-es`, luego `pip install huggingface_hub` y `huggingface-cli login` |
| Chrome o Edge | Teleprompter para grabar tu voz | — |
| Micrófono | Tu voz | Uno USB sencillo basta; graba en un cuarto con poco eco |
| *(Opcional)* ComfyUI + ACE-Step 1.5 | Música de fondo generada por IA | Si no lo tienes, el kit sintetiza una música sencilla |

Espacio en disco: unos 3 GB (Docker, el modelo de voz y los videos de cada episodio).

---

## 3. Instalar

```bash
git clone https://github.com/jhonsu01/kit-explicado-con-momos.git
cd kit-explicado-con-momos
```

**Windows (PowerShell):**

```powershell
powershell -ExecutionPolicy Bypass -File setup\setup.ps1
```

**macOS / Linux:**

```bash
bash setup/setup.sh
```

El instalador revisa Node, Python, ffmpeg y Docker (en Windows instala con `winget` lo que falte), luego ejecuta `npm install`, `pip install -r requirements.txt` y descarga las fuentes libres.

Después abre `config.json` y cambia `"handle"` por tu @ de YouTube:

```json
{ "handle": "@tu_canal" }
```

Comprueba que todo está bien:

```bash
python setup/check.py
```

Debe terminar en **«Todo listo.»**

---

## 4. Prueba rápida con el demo

El episodio `episodios/ep00_demo` dura menos de un minuto y sirve para comprobar que todo funciona:

```bash
python execution/split_sentences.py ep00_demo
python tts/voz_guia.py ep00_demo
python execution/build_timeline.py ep00_demo
node engine/render.mjs ep00_demo es all --still auto
python execution/sheet.py ep00_demo es 1,2,3
node engine/render.mjs ep00_demo es all
python execution/make_audio.py ep00_demo
python execution/assemble.py ep00_demo
```

El resultado queda en `episodios/ep00_demo/output/`: `demo_ES_con_voz.mp4`, `demo_ES_muda.mp4`, los subtítulos `.srt` y `teleprompter.html`.

La primera vez, `voz_guia.py` tarda varios minutos porque instala Phonon dentro de Docker y descarga el modelo. Las siguientes veces es rápido.

---

## 5. Producir un episodio, paso a paso

### 5.1 Crear la carpeta

```bash
python execution/nuevo_episodio.py ep01_mi_tema "Título del video"
```

Crea `episodios/ep01_mi_tema/` con `guion.md`, `scenes.mjs`, `thumbs.mjs`, `meta.json` y `fuentes/README.md`.

### 5.2 Investigar y escribir las fuentes

En `fuentes/README.md`, una fila por dato: `F1`, `F2`… con el dato exacto y el enlace. Separa siempre:

- **Lo comprobado** (estudios, documentos oficiales, cifras públicas).
- **Lo que alguien afirma** («según X…»). Dilo así también en el guion.

### 5.3 Escribir el guion

`guion.md` tiene 10 escenas con este formato exacto (el kit lo lee así):

```markdown
## Escena 1. Nombre de la escena

**ES:** Todo el texto de la escena en un solo párrafo. Cada frase termina en punto. [F1]
```

Reglas que funcionan:

- **1.250 a 1.350 palabras** para pasar de 8:01 con margen.
- Escena 1 = **gancho**: una situación concreta y la promesa de lo que vas a contar.
- Una escena de **«letra pequeña»**: lo que no está probado. Da credibilidad y te protege.
- Termina con un **resumen** y **una pregunta** para los comentarios.
- Escribe los números como se dicen («doscientas cinco»), porque así los lee la voz guía y así los leerás tú.
- Si quieres el guion también en inglés, añade debajo de cada `**ES:**` una línea `**EN:**`. El kit genera entonces las dos versiones.

Cuenta las palabras:

```bash
python -c "import re;s=open('episodios/ep01_mi_tema/guion.md',encoding='utf-8').read();t=re.findall(r'\*\*ES:\*\* (.*)',s);print(sum(len(re.sub(r'\[F\d+\]','',x).split()) for x in t))"
```

### 5.4 Voz guía y línea de tiempo

```bash
python execution/split_sentences.py ep01_mi_tema
python tts/voz_guia.py ep01_mi_tema
python execution/build_timeline.py ep01_mi_tema
```

`build_timeline.py` ralentiza la voz guía al 85 % (para que sea cómoda de seguir) y deja pausas de 0,85 s entre frases y 2,4 s entre escenas. Al final imprime la duración total y la de cada escena. **Si queda por debajo de 8:01, alarga el guion.**

### 5.5 Dibujar las escenas

Edita `scenes.mjs` (ver la sección 6). Revisa con fotogramas de prueba, un fotograma por frase:

```bash
node engine/render.mjs ep01_mi_tema es all --still auto
python execution/sheet.py ep01_mi_tema es 1,2,3,4,5,6,7,8,9,10
```

Abre las hojas `build/es/stills/sheet_s1.jpg`… y busca:

- textos encimados o cortados en los bordes,
- escenas vacías al principio,
- símbolos que salen con otra letra (✓ → ≠ ½ ↑),
- el mensaje **«SIN COINCIDENCIA»** en la consola (una frase que tu código busca y no existe).

Corrige y repite hasta que todo se vea bien. Entonces renderiza el video completo:

```bash
node engine/render.mjs ep01_mi_tema es all --jobs 6
```

`--jobs` es el número de escenas que se renderizan a la vez (usa más o menos según tu procesador).

### 5.6 Música, mezcla y versiones

```bash
python execution/make_audio.py ep01_mi_tema [musica.wav]
python execution/assemble.py ep01_mi_tema
```

- Sin `musica.wav`, el kit sintetiza una música sencilla. Con un archivo, lo repite con fundidos y lo ajusta al mismo volumen.
- La música **baja sola** cuando hay voz.
- `meta.json → "golpes"`: palabras que, si aparecen en una frase, llevan un golpe sonoro (por ejemplo, una cifra importante).
- `assemble.py` crea la versión con voz guía (−14 LUFS, el nivel de YouTube), la **versión muda** (para tu voz), los subtítulos y el teleprompter.

**Música con IA (opcional):** con ComfyUI abierto y el modelo ACE-Step 1.5 turbo instalado, pon la carpeta de salida de ComfyUI en `config.json → comfyui_output` y ejecuta:

```bash
python execution/comfy_music.py musica.wav 150 85 "F major" 2202 "chill lofi hip hop instrumental, mellow electric piano, relaxed drums, no vocals"
```

### 5.7 Miniaturas

Edita `thumbs.mjs` del episodio y ejecuta, desde la carpeta del episodio:

```bash
node thumbs.mjs
```

Crea `output/miniatura_A_es.png` y `output/miniatura_B_es.png` (1280 × 720). Míralas a tamaño pequeño: si no se entienden en un segundo, simplifícalas.

### 5.8 Textos para YouTube

Completa `meta.json` (descripción, capítulos, pregunta, etiquetas) y ejecuta:

```bash
python execution/publicacion.py ep01_mi_tema
```

Crea `output/publicacion_es.txt` con el título (máximo 100 caracteres), la descripción con capítulos y las etiquetas.

---

## 6. Escribir las escenas

Cada escena es una función de JavaScript que recibe `t` (segundos desde que empieza la escena) y devuelve dibujo SVG. Mira `episodios/ep00_demo/scenes.mjs`: está comentado.

```js
export function s1(t, ctx) {
  const tDato = at(ctx, /veinte versiones/);          // segundo en que se dice esa frase
  let o = paper(t) + floor(FL);                         // fondo y suelo
  if (t > tDato) o += card(t, tDato, 600, 300, ["20 VERSIONES"], { size: 70, w: 420, color: P.yellow });
  o += momo(200, t, { face: t > tDato ? "shock" : "think" });
  return o;
}
```

### Coordenadas

- Las escenas se escriben en un lienzo de **1080 de ancho × 1080 de alto**. El motor lo reparte a 1920 de ancho con `X()`.
- Los ayudantes (`card`, `stamp`, `arrow`, `actor`, `robot`, `coin`…) ya aplican `X()`.
- Si dibujas a mano con `rect`, `circ`, `path` o `text`, usa `X(x)` o envuelve con `shift(x, ...)`.
- **No le pases `X(x)` a `coin()`**: ya lo aplica por dentro y se desplazaría dos veces.
- El suelo está en `y = 905`.

### Ayudantes principales (`engine/lib.mjs`)

| Ayudante | Qué dibuja |
| --- | --- |
| `paper(t)`, `floor(905)` | Fondo de papel y suelo |
| `banner(t, t0, "TEXTO", color)` | Cinta de título arriba |
| `card(t, t0, x, y, ["LÍNEA 1", "LÍNEA 2"], { size, w, color, accent, ink, rot })` | Tarjeta que aparece con un rebote. `accent` colorea la primera línea |
| `stamp(t, t0, x, y, "TEXTO", color, size, rot)` | Sello inclinado |
| `arrow(x1, y1, x2, y2, color, grosor, curva, progreso)` | Flecha que se dibuja |
| `actor({ who, x, y, scale, facing, actions, face, colors, keys, grounded }, t)` | Personaje animado |
| `robot(x, y, escala, t, "happy" \| "money")` | Robot de IA |
| `chart`, `coin`, `bill`, `phone`, `bubble` | Gráfica, moneda, billete, celular, globo de diálogo |
| `pop(t, t0)`, `fade(t, t0)`, `easeOut(x)`, `lerp(a, b, x)` | Animación |

### Personajes y caras

- `who`: `"momo"` (protagonista), `"cunado"`, `"extra"`, `"vendedor"`, `"programador"`. Cambia colores con `colors: { shirt: "#4fb3e0" }`.
- `actions`: `idle`, `walk`, `run`, `wave`, `talk`, `point`, `shout`, `hands_up`, `fear`, `look_around`, `fall`, `lie_hurt` y más (ver `engine/stickmotion/actions.js`).
- `face`: `shock` (ojos grandes y boca en «O»), `happy`, `smug`, `think` (con «?»), `sweat`, `cry`, `angry`, `money`.
- Poses propias con `keys`. Por ejemplo, acostado boca arriba con los brazos hacia arriba:
  `grounded: false, keys: [{ t: 0, pose: { R: -88, armF: 96, elbF: 48, armB: 88, elbB: 52 } }]`.

### Buenas prácticas visuales

- Que cada frase importante tenga **algo que aparece** en pantalla.
- Nunca una escena vacía más de 3 o 4 segundos.
- Textos en mayúsculas, cortos, en tarjetas. Nada de párrafos.
- **No uses logotipos ni imágenes de marcas, juegos o personas reales.** Nómbralos solo con texto.
- Si dices «según X» en la voz, la tarjeta también debe decir «SEGÚN X» o «SIN VERIFICAR».

---

## 7. Grabar tu voz y montar el final

### Grabar

1. Abre `output/teleprompter.html` con doble clic, en **Chrome o Edge**. No lo abras dentro de un navegador integrado en otra app: suelen bloquear el micrófono.
2. **▶ Ensayar**: la frase actual se pinta de amarillo al ritmo exacto del video. Activa «Voz guía» con audífonos si quieres escuchar el ritmo.
3. **● Grabar** (tecla `R`) y **■ Detener** (`Espacio`). Se descarga un `.wav` que **ya empieza en el 0:00 del video**, aunque grabes desde una escena intermedia.
4. Si te equivocas, elige la escena en «Empezar desde» y graba solo esa parte.

El video dura lo que dura la voz guía, pase lo que pase: sigue el resaltado amarillo.

### Medir el desfase

Casi siempre empiezas a hablar un poco tarde (0,3 a 0,6 s). Mídelo:

```bash
python execution/lag_take.py ep01_mi_tema es ruta/a/voz_es_desde_0m00s0_XXXX.wav
python execution/analyze_take.py ep01_mi_tema es ruta/a/voz_es_desde_0m00s0_XXXX.wav
```

`lag_take.py` imprime la **mediana** del desfase (por ejemplo `+0.46 s`). Si un tramo da un valor muy distinto con correlación baja, suele ser un cambio de escena: ignóralo. `analyze_take.py` te dice el ruido de fondo y cuántas muestras saturaron.

### Montar el final

```bash
python execution/final_voice.py ep01_mi_tema es ruta/a/voz.wav 0.46 episodios/ep01_mi_tema/output/mi_tema_ES_FINAL.mp4
```

Limpia la voz (quita chasquidos, saturación y ruido, ecualiza, comprime), la mezcla con la música y deja el volumen a −14 LUFS. **Mira el resultado antes de publicar.**

---

## 8. Publicar en YouTube

1. Sube `..._ES_FINAL.mp4` en YouTube Studio.
2. Copia el **título**, la **descripción** y las **etiquetas** de `output/publicacion_es.txt`.
3. «No, no es contenido para niños».
4. **Contenido alterado o sintético:** «No» si la voz es tuya. «Sí» si publicas con voz sintética.
5. Idioma del video: el que corresponda.
6. **Pruebas A/B** → «Solo miniatura» → sube `miniatura_A` y `miniatura_B` → «Establecer prueba».
7. Visibilidad: Pública. Espera a que terminen las verificaciones y publica.
8. Sube tus fuentes (`fuentes/README.md` y el guion) a un repositorio público de GitHub y pon el enlace en la descripción.

---

## 9. Problemas comunes

| Problema | Solución |
| --- | --- |
| La voz guía en español falla al descargar el modelo | Acepta los términos de `gradium/phonon-40m-es` en Hugging Face y ejecuta `huggingface-cli login`. |
| No tengo Docker | `pip install ptts` y usa `python tts/voz_guia.py <ep> --nativo`. |
| «SIN COINCIDENCIA» al renderizar | La expresión de `at(ctx, /.../)` no aparece en ninguna frase de esa escena. Cópiala del guion tal cual (sin `[F1]`). |
| Un símbolo sale con otra letra o como cuadro | Las fuentes no tienen ✓ → ≠ ½ ↑. Escríbelo con palabras. |
| Una moneda aparece fuera de lugar | Le pasaste `X(x)` a `coin()`. Pásale `x` sin `X()`. |
| El video dura menos de 8:01 | Alarga el guion y repite desde `split_sentences.py`. |
| El micrófono no funciona en el teleprompter | Ábrelo en Chrome o Edge y permite el micrófono (ícono del candado → Micrófono → Permitir). |
| Las tildes salen raras en la consola de Windows | Los scripts ya fuerzan UTF-8; si usas otros, ejecuta antes `set PYTHONIOENCODING=utf-8`. |
| La música tapa la voz | Baja el volumen de la música en `make_audio.py` (`mus * duck * 0.55`). |

---

## 10. Licencias

| Parte | Licencia |
| --- | --- |
| Código de este kit | MIT (ver `LICENSE`) |
| Rig de personajes StickMotion (`engine/stickmotion/`) | MIT |
| Fuentes Bebas Neue, Patrick Hand, Archivo Black | SIL Open Font License (se descargan de Google Fonts) |
| Motor de voz `ptts` (Phonon) | MIT o Apache-2.0 |
| Voz guía en español (`gradium/phonon-40m-es`) | **CC BY-NC 4.0: no comercial.** Úsala solo para ensayar. |
| Voz en inglés (`gradium/phonon-31m-en`, Preston) | Apache-2.0 |
| ACE-Step 1.5 (música, opcional) | Revisa la licencia del modelo que descargues |

Los videos que hagas son tuyos. Si este kit te sirve, una mención a @jhonsu777 se agradece.

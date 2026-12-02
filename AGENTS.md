# Instrucciones para agentes de IA

Eres un agente (Claude Code, Codex, Gemini CLI u otro) ayudando a una persona a usar este kit para producir videos «explicado con momos». La guía humana completa está en **GUIA.md**: léela antes de producir un episodio.

## 1. Instalar (cuando te pidan «instala el kit»)

1. Detecta el sistema operativo.
2. Ejecuta `python setup/check.py` (o `python3`). Te dice qué falta.
3. Para cada cosa que falte, **pide permiso a la persona antes de instalar** y luego instálalo:
   - Windows: `winget install --id OpenJS.NodeJS.LTS -e`, `winget install --id Python.Python.3.12 -e`, `winget install --id Gyan.FFmpeg -e`, `winget install --id Docker.DockerDesktop -e`.
   - macOS: `brew install node python ffmpeg` y `brew install --cask docker`.
   - Linux (Debian/Ubuntu): `sudo apt install nodejs npm python3 python3-pip ffmpeg docker.io` (Node 20+ puede requerir NodeSource).
   - Después de instalar, la terminal puede necesitar reiniciarse para ver el nuevo PATH.
4. Ejecuta `npm install`, `python -m pip install -r requirements.txt` y `python setup/fonts.py`.
5. Pide a la persona su @ de YouTube y escríbelo en `config.json → handle`.
6. Voz guía en español: la persona debe aceptar los términos de `gradium/phonon-40m-es` en Hugging Face e iniciar sesión (`pip install huggingface_hub` y `huggingface-cli login`). **Tú no escribes ni lees su token**: pídele que lo haga ella.
7. Repite `python setup/check.py` hasta ver «Todo listo.».
8. Prueba el demo completo (GUIA.md, sección 4) y muéstrale `episodios/ep00_demo/output/demo_ES_con_voz.mp4`.

## 2. Producir un episodio

Sigue GUIA.md sección 5, en este orden, y **no saltes la revisión de fotogramas**:

1. `python execution/nuevo_episodio.py epNN_tema "Título"`.
2. Investiga y escribe `fuentes/README.md` (una fila por dato, con enlace). Distingue lo comprobado de lo que alguien afirma.
3. Escribe `guion.md` (10 escenas, 1.250 a 1.350 palabras, formato `## Escena N. Nombre` + `**ES:** ...`). **Pide aprobación del guion antes de producir.**
4. `split_sentences.py` → `tts/voz_guia.py` → `build_timeline.py`. Si dura menos de 8:01, alarga el guion.
5. Escribe `scenes.mjs` (GUIA.md sección 6). Renderiza fotogramas con `--still auto`, arma las hojas con `sheet.py` y **míralas** (lee las imágenes). Corrige textos encimados, bordes cortados, escenas vacías, símbolos sin fuente y cualquier «SIN COINCIDENCIA».
6. Render completo → `make_audio.py` → `assemble.py` → `node thumbs.mjs` (revisa las miniaturas) → `publicacion.py`.
7. Entrega a la persona: versión muda, teleprompter, miniaturas y textos.
8. Cuando te pase su grabación: `lag_take.py` (usa la mediana), `analyze_take.py`, `final_voice.py`.

## 3. Reglas

- **Nunca publiques** en YouTube, GitHub ni en ningún otro sitio sin una orden explícita de la persona.
- **Honestidad con los datos:** cada dato con su fuente `[F#]`. Lo que no esté verificado se dice como afirmación de alguien («según X»), también en las tarjetas del video. No infles cifras.
- **Sin logotipos ni imágenes de terceros** (marcas, juegos, personas reales): solo texto y dibujos propios.
- La voz guía en español es **CC BY-NC**: solo para ensayar. El video publicado lleva la voz de la persona.
- No leas, imprimas ni subas tokens, contraseñas o archivos `.env`.
- Antes de decir que algo está listo, **compruébalo**: duración, volumen (`ffmpeg -af ebur128`), fotogramas.
- Tema nuevo: busca en YouTube si ya existe un video animado o «explicado con…» con el mismo enfoque. Si existe, avisa y propone otro ángulo.

# Kit «explicado con momos»

Crea videos explicativos animados con muñequitos de palitos, **con tu propia voz**, a partir de un guion con fuentes verificables.

El kit hace el trabajo pesado:

1. **Voz guía** de tu guion, frase por frase (Phonon, en Docker).
2. **Línea de tiempo** exacta de cada frase.
3. **Animación** de cada escena sincronizada con lo que se dice (motor propio en SVG, 1920 × 1080, 30 fps).
4. **Música** que baja sola cuando hay voz, y mezcla a −14 LUFS.
5. Versión **con voz guía**, versión **muda**, subtítulos `.srt` y **miniaturas A/B**.
6. **Teleprompter** en el navegador para grabar tu voz al ritmo exacto del video.
7. **Montaje final**: mide cuánto tarde empezaste a hablar, limpia tu voz y la mezcla.

Es el mismo flujo con el que @jhonsu777 produce la serie *explicado con momos* en YouTube.

## Empezar

```bash
git clone https://github.com/jhonsu01/kit-explicado-con-momos.git
cd kit-explicado-con-momos
```

- **Windows:** `powershell -ExecutionPolicy Bypass -File setup\setup.ps1`
- **macOS / Linux:** `bash setup/setup.sh`

Pon tu @ en `config.json`, ejecuta `python setup/check.py` y prueba el demo (sección 4 de la guía).

**¿Usas un agente de IA?** Abre esta carpeta en Claude Code, Codex, Gemini CLI u otro y dile: *«Lee AGENTS.md e instala el kit»*.

## Documentación

- **[GUIA.md](GUIA.md)**: la guía completa, paso a paso (formato, instalación, producción, grabación, publicación y problemas comunes).
- **[AGENTS.md](AGENTS.md)**: instrucciones para agentes de IA.

## Estructura

```
config.json          tu @ (marca de agua) y ajustes
engine/              motor de dibujo y render (lib.mjs, render.mjs, teleprompter, rig StickMotion)
execution/           scripts: guion → frases, línea de tiempo, mezcla, montaje, medición de tu voz
tts/                 voz guía con Phonon (Docker o nativo)
setup/               instaladores, descarga de fuentes y comprobación del equipo
episodios/ep00_demo/ episodio de prueba y plantilla
```

## Requisitos

Node.js 20+, Python 3.11+, ffmpeg y Docker Desktop (o Phonon nativo). Opcional: ComfyUI con ACE-Step 1.5 para generar música.

## Licencia

Código MIT. Las voces y las fuentes tienen sus propias licencias: ver la sección 10 de [GUIA.md](GUIA.md). La voz guía en español es **no comercial**: úsala solo para ensayar y publica con tu voz.

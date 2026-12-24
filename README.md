# Scene Sandbox

Visor local de personajes 3D con Vue, TypeScript y Babylon.js. Requiere Bun 1.3.12 y Node 22.12 o 24+. Se probó en Windows con Node 24 y Brave.

```sh
bun install --frozen-lockfile
bun run dev
```

Abrir [Scene Sandbox](http://127.0.0.1:5186). Para probar WebGL directamente, abrir [el modo de compatibilidad](http://127.0.0.1:5186/?webgl).

## Uso

- El catálogo se cierra desde su cabecera y se recupera en el borde inferior izquierdo. El navegador recuerda si estaba abierto en escritorio.
- El botón **Studio** de la esquina inferior derecha abre los ajustes de calidad, iluminación, campo de visión y giro automático. En escritorio se puede explorar el catálogo y girar el modelo con el estudio abierto. Pulsar **Esc** o la cruz para cerrarlo. En móviles en vertical, los ajustes aparecen debajo de la vista previa.
- Pulsar **F** para ver la escena en pantalla completa. Mover el puntero para recuperar los controles o pulsar **Esc** para salir. Las flechas **←** y **→** recorren los resultados de la búsqueda incluso en esta vista.
- Seleccionar una figura o arrastrar un archivo GLB 2.0 autocontenido. Las importaciones duran hasta recargar la página.
- Arrastrar para orbitar, usar la rueda para acercarse y arrastrar con el botón derecho para desplazar la cámara.
- El visor se abre en **Full body** (cuerpo entero). La barra central permite cambiar a retrato, ajustar el zoom, restablecer la cámara y activar el giro. Al pasar el puntero por las lupas aparece el porcentaje respecto al encuadre elegido. En pantallas estrechas se puede ampliar con dos dedos.
- **Capture** guarda el fotograma del lienzo como PNG sin los paneles del editor.

## Desarrollo

| Comando                | Función                                                                                          |
| ---------------------- | ------------------------------------------------------------------------------------------------ |
| `bun run check`        | Ejecuta todas las comprobaciones, incluida la prueba en Brave                                    |
| `bun run format`       | Aplica el formato de Oxfmt                                                                       |
| `bun run format:check` | Comprueba el formato sin cambiar archivos                                                        |
| `bun run lint`         | Ejecuta Oxlint con reglas de Vue y TypeScript                                                    |
| `bun run lint:fix`     | Aplica las correcciones automáticas de Oxlint                                                    |
| `bun run analyze`      | Analiza código sin uso, duplicación y arquitectura con Fallow                                    |
| `bun run type-check`   | Valida tipos y plantillas con vue-tsc                                                            |
| `bun run test`         | Ejecuta las pruebas unitarias con Vitest                                                         |
| `bun run build`        | Comprueba tipos y genera dist con Vite 8, Rolldown, Oxc y Lightning CSS                          |
| `bun run test:e2e`     | Abre la compilación existente en Brave mediante Playwright. Configurar BRAVE_PATH para otra ruta |

## Renderizador

La inicialización se adaptó de Figure Haven, `src/components/3d/ThreeDScene.vue` (d8e0d7a), `src/stores/quality.ts` y `src/types/index.ts`. Se mantiene Babylon.js 8.51.2. El proyecto es independiente de la aplicación de origen.

- `src/render/engine.ts` intenta usar WebGPU y vuelve a crear el lienzo para WebGL si falla la inicialización.
- `src/render/scene.ts` gestiona cámara orbital, luz ambiental HDR, luces de estudio, sombras, mapeo de tonos neutro y sustitución del modelo. El motor permanece activo al cambiar de personaje.
- `src/render/quality.ts` define los niveles de calidad y los cuatro estudios.
- `src/catalog.ts` asocia cada identificador con un GLB en `public/models` y una captura en `public/portraits`.

## Recursos

Las once figuras son muestras estáticas de [Mint](https://mint.gg/free-3d-models/collection/characters/realistic), bajo [CC0](https://creativecommons.org/publicdomain/zero/1.0/). La URL de origen de cada figura se obtiene añadiendo su identificador a `https://mint.gg/free-3d-models/`. Las miniaturas proceden del visor. Los nombres narrativos solo identifican las muestras en este catálogo.

La iluminación ambiental procede de [Studio Small 08 de Poly Haven](https://polyhaven.com/a/studio_small_08). Las figuras sirven para probar materiales y luces. Las texturas y mallas de muestra limitan el detalle facial en primer plano.
# scene-sandbox

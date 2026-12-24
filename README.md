# Scene Sandbox

Visor local de personajes 3D con Vue, TypeScript y Babylon.js. Requiere Bun 1.3.12 y Node 22.12 o 24+. Se probó en Windows con Node 24 y Brave.

```sh
bun install --frozen-lockfile
bun run dev
```

Abrir [Scene Sandbox](http://127.0.0.1:5186). Para probar WebGL directamente, abrir [el modo de compatibilidad](http://127.0.0.1:5186/?webgl).

## Almacenamiento en Hinzky

El catálogo usa Garage en la red local de Hinzky. El servidor de desarrollo y `bun run preview` firman peticiones de lectura durante cinco minutos. El navegador sigue una redirección y descarga cada GLB y cada retrato directamente por HTTPS. Servir únicamente `dist` sin el servidor de firma deja el catálogo sin acceso a los modelos. Las importaciones locales siguen disponibles.

La configuración sigue las variables de Figure Haven. Crear `.env.local` en la raíz con los valores siguientes y las credenciales de solo lectura de `scene-reader`. No usar el prefijo `VITE_` para estas variables.

```dotenv
S3_ENDPOINT=https://s3.192.168.50.2.nip.io
S3_REGION=us-east-1
S3_BUCKET=scene-sandbox
S3_FORCE_PATH_STYLE=true
S3_ACCESS_KEY=<identificador de lectura>
S3_SECRET_KEY=<clave de lectura>
```

El navegador necesita confiar en la CA local de Hinzky. Los orígenes permitidos son localhost y 127.0.0.1 en los puertos 5186 (desarrollo), 4173 (preview) y 4192 (pruebas). Las pruebas unitarias usan credenciales ficticias. La prueba en Brave necesita acceso a Hinzky. La configuración de infraestructura está en `kube-monorepo/garage`.

## Uso

- En **Characters**, pulsa la ruta para desplegar las colecciones de Garage. Abre un juego y elige su versión o categoría. El número de cada carpeta indica cuántos modelos contiene. Puedes explorar otras carpetas sin cambiar la figura en escena.
- **Grid view** muestra las miniaturas y **File list** presenta los nombres originales de los archivos.
- **Search all folders** busca por nombre, archivo o ruta en toda la biblioteca. Al elegir una figura y pulsar **Clear** se abre su carpeta. Mantén el puntero sobre una tarjeta para ver la ruta original.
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
- `src/catalog.ts` permite firmar exclusivamente `models/<id>.glb` y `portraits/<id>.png` dentro de `scene-sandbox`. El bucket privado `3dfiles` conserva los originales por separado. Sus archivos comprimidos requieren conversión antes de poder abrirse como GLB.

## Recursos

El índice `src/collection.json` contiene las 292 rutas originales del bucket privado `3dfiles`. Conserva las subcarpetas y su grafía, incluida `wuthering-waves/monters`. Las dos bases se encuentran en `base`. Las importaciones locales se agrupan aparte y duran hasta recargar la página.

Cada archivo tiene una vista estática y una miniatura renderizada en Babylon. Si el paquete contiene varias mallas PMX se eligió la principal por tamaño, sin enumerar las variantes internas ni importar animaciones. Se preservan las versiones que vienen en archivos distintos. Los materiales se adaptaron a glTF y pueden diferir del sombreado original.

Por ejemplo, `genshin-impact/v10/RaidenShogun.zip` corresponde a `models/genshin-impact/v10/raidenshogun.glb` y `portraits/genshin-impact/v10/raidenshogun.png` en `scene-sandbox`. Para ampliar el catálogo, preparar ambos objetos privados con el identificador de `src/catalog.ts` y añadir la ruta de origen al índice. El visor no enumera el bucket ni descarga los archivos de origen.

La iluminación ambiental procede de [Studio Small 08 de Poly Haven](https://polyhaven.com/a/studio_small_08).

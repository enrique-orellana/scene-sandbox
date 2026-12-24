# Scene Sandbox

Visor local de escenas 3D publicadas con Vue, TypeScript y Babylon.js. Requiere Bun 1.3.12 y Node 22.12 o 24+. Se probó en Windows con Node 24 y Brave.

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
S3_BUCKET=scene-catalog
S3_FORCE_PATH_STYLE=true
S3_ACCESS_KEY=<identificador de lectura>
S3_SECRET_KEY=<clave de lectura>
```

El navegador necesita confiar en la CA local de Hinzky. Los orígenes permitidos son localhost y 127.0.0.1 en los puertos 5186 (desarrollo), 4173 (preview) y 4192 (pruebas). Las pruebas unitarias usan credenciales ficticias. La prueba en Brave necesita acceso a Hinzky. La configuración de infraestructura está en `kube-monorepo/garage`.

## Uso

- **Catalog** muestra únicamente las escenas aprobadas. La primera entrada se abre al iniciar el visor.
- Para abrir una escena, entra en **Scenes** y elige el juego. También se puede enlazar una entrada por su identificador, como [Heartstopper Strike](http://127.0.0.1:5186/?model=scenes/genshin-impact/v20/shikanoinheizou-rar/heartstopper-strike). Si el identificador no figura en el catálogo, se abre el modelo predeterminado.
- **Grid view** muestra las miniaturas y **File list** presenta los nombres originales de los archivos.
- **Search all folders** busca por nombre, archivo o ruta entre las escenas publicadas y las importaciones locales. Al elegir una figura y pulsar **Clear** se abre su carpeta. Mantén el puntero sobre una tarjeta para ver la ruta original.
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
- `server/storage.ts` firma solo los modelos y las miniaturas enumerados en `src/catalog.ts`. El navegador no tiene acceso al archivo privado de originales `3dfiles` ni a las credenciales de Garage.

## Recursos

El bucket privado `scene-catalog` contiene exclusivamente las escenas terminadas que el propietario aprueba para publicación. Cada escena tiene un GLB y una miniatura PNG en `scenes/<id del personaje>/`. El índice `catalog.json` coincide con `src/collection.json`, la lista que permite al servidor firmar las descargas. El campo `subjectId` identifica la referencia de trabajo sin exponerla en el visor.

Para publicar una escena aprobada, subir y verificar solo su GLB y su PNG, añadir la entrada a `src/collection.json` y publicar ese archivo como `catalog.json`. La primera entrada define la escena inicial. Verificar con `bun run check`.

Los modelos de trabajo permanecen en `scene-sandbox` y los originales en `3dfiles`. No sincronizar esos buckets con el catálogo publicado. Las importaciones manuales son locales y duran hasta recargar la página.

La iluminación ambiental procede de [Studio Small 08 de Poly Haven](https://polyhaven.com/a/studio_small_08).

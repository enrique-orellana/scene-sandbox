# Graph Report - scene-sandbox  (2026-12-24)

## Corpus Check
- 18 files · ~7,268 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 5 file(s) not represented in the graph (top: (none) 2, .lock 1, .hdr 1)

## Summary
- 193 nodes · 279 edges · 11 communities
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 5 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `a9f69941`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- package.json
- App.vue
- scripts
- dependencies
- compilerOptions
- scene.ts
- .oxlintrc.json
- ModelFolders.vue
- .oxfmtrc.json
- Scene Sandbox
- storage.ts

## God Nodes (most connected - your core abstractions)
1. `scripts` - 13 edges
2. `compilerOptions` - 11 edges
3. `createScene()` - 8 edges
4. `Scene Sandbox` - 6 edges
5. `storage()` - 6 edges
6. `closeDrawer()` - 5 edges
7. `choose()` - 5 edges
8. `catalog` - 5 edges
9. `vite` - 5 edges
10. `vue` - 5 edges

## Surprising Connections (you probably didn't know these)
- `fixture()` --calls--> `storage()`  [EXTRACTED]
  tests/storage.test.ts → server/storage.ts
- `configurePreviewServer()` --calls--> `storage()`  [EXTRACTED]
  vite.config.ts → server/storage.ts
- `configureServer()` --calls--> `storage()`  [EXTRACTED]
  vite.config.ts → server/storage.ts
- `importFile()` --calls--> `inspectGLB()`  [EXTRACTED]
  src/App.vue → src/catalog.ts
- `matches` --calls--> `searchCatalog()`  [EXTRACTED]
  src/App.vue → src/catalog.ts

## Import Cycles
- None detected.

## Communities (11 total, 0 thin omitted)

### Community 0 - "package.json"
Cohesion: 0.08
Nodes (30): devDependencies, @aws-sdk/client-s3@^3.1197.0, @aws-sdk/s3-request-presigner@^3.1197.0, fallow@4.0.0, oxfmt@0.84.0, oxlint@1.99.0, playwright-core@1.58.2, @types/node@24 (+22 more)

### Community 1 - "App.vue"
Cohesion: 0.06
Nodes (41): browse(), busy, cards, catalogOpen, changeLayout(), characters, choose(), closeDrawer() (+33 more)

### Community 2 - "scripts"
Cohesion: 0.15
Nodes (13): scripts, analyze, build, check, dev, format, format:check, lint (+5 more)

### Community 3 - "dependencies"
Cohesion: 0.20
Nodes (9): dependencies, @babylonjs/loaders@8.51.2, @fontsource-variable/inter@5.2.8, lucide-vue-next@0.563.0, vue@3.5.28, @babylonjs/loaders, @fontsource-variable/inter, lucide-vue-next (+1 more)

### Community 4 - "compilerOptions"
Cohesion: 0.15
Nodes (12): compilerOptions, allowImportingTsExtensions, isolatedModules, lib, module, moduleResolution, noEmit, skipLibCheck (+4 more)

### Community 5 - "scene.ts"
Cohesion: 0.14
Nodes (17): @babylonjs/core@8.51.2, @babylonjs/core, initEngine(), defaults, presets, QualityLevel, QualitySettings, Settings (+9 more)

### Community 6 - ".oxlintrc.json"
Cohesion: 0.25
Nodes (7): categories, correctness, env, browser, ignorePatterns, plugins, $schema

### Community 7 - "ModelFolders.vue"
Cohesion: 0.21
Nodes (11): Character, dismiss(), emit, expanded, navigate(), open, props, toggle (+3 more)

### Community 8 - ".oxfmtrc.json"
Cohesion: 0.33
Nodes (5): ignorePatterns, printWidth, $schema, semi, singleQuote

### Community 9 - "Scene Sandbox"
Cohesion: 0.29
Nodes (6): Almacenamiento en Hinzky, Desarrollo, Recursos, Renderizador, Scene Sandbox, Uso

### Community 11 - "storage.ts"
Cohesion: 0.14
Nodes (13): vitest, paths, storage(), matches, catalog, inspectGLB(), locationLabel(), searchCatalog() (+5 more)

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `scripts` connect `scripts` to `package.json`?**
  _High betweenness centrality (0.099) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `createScene()` (e.g. with `load()` and `reset()`) actually correct?**
  _`createScene()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.0773109243697479 - nodes in this community are weakly interconnected._
- **Why does `vue` connect `dependencies` to `package.json`, `App.vue`, `ModelFolders.vue`?**
  _High betweenness centrality (0.093) - this node is a cross-community bridge._
- **Should `App.vue` be split into smaller, more focused modules?**
  _Cohesion score 0.0595959595959596 - nodes in this community are weakly interconnected._
- **Why does `lucide-vue-next` connect `dependencies` to `package.json`, `App.vue`, `ModelFolders.vue`?**
  _High betweenness centrality (0.090) - this node is a cross-community bridge._
- **Should `scene.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.14285714285714285 - nodes in this community are weakly interconnected._
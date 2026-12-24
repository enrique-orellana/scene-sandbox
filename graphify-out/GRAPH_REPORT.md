# Graph Report - scene-sandbox  (2026-12-24)

## Corpus Check
- 14 files · ~3,930 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 16 file(s) not represented in the graph (top: .glb 11, (none) 2, .lock 1)

## Summary
- 136 nodes · 180 edges · 10 communities (9 shown, 1 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 3 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- package.json
- App.vue
- scripts
- dependencies
- compilerOptions
- scene.ts
- .oxlintrc.json
- browser.mjs
- .oxfmtrc.json
- Scene Sandbox

## God Nodes (most connected - your core abstractions)
1. `scripts` - 13 edges
2. `compilerOptions` - 10 edges
3. `createScene()` - 7 edges
4. `Scene Sandbox` - 5 edges
5. `inspectGLB()` - 4 edges
6. `initEngine()` - 4 edges
7. `vite` - 4 edges
8. `vue` - 4 edges
9. `@babylonjs/core` - 4 edges
10. `presets` - 4 edges

## Surprising Connections (you probably didn't know these)
- `importFile()` --calls--> `inspectGLB()`  [EXTRACTED]
  src/App.vue → src/catalog.ts
- `createScene()` --calls--> `initEngine()`  [EXTRACTED]
  src/render/scene.ts → src/render/engine.ts

## Import Cycles
- None detected.

## Communities (10 total, 1 thin omitted)

### Community 0 - "package.json"
Cohesion: 0.10
Nodes (25): devDependencies, fallow@4.0.0, oxfmt@0.84.0, oxlint@1.99.0, @types/node@24, typescript@5.9.3, vite@8.4.6, @vitejs/plugin-vue@6.1.2 (+17 more)

### Community 1 - "App.vue"
Cohesion: 0.08
Nodes (25): busy, characters, choose(), drawer, error, expanded, host, importFile() (+17 more)

### Community 2 - "scripts"
Cohesion: 0.15
Nodes (13): scripts, analyze, build, check, dev, format, format:check, lint (+5 more)

### Community 3 - "dependencies"
Cohesion: 0.20
Nodes (9): dependencies, @babylonjs/loaders@8.51.2, @fontsource-variable/inter@5.2.8, lucide-vue-next@0.563.0, vue@3.5.28, @babylonjs/loaders, @fontsource-variable/inter, lucide-vue-next (+1 more)

### Community 4 - "compilerOptions"
Cohesion: 0.17
Nodes (11): compilerOptions, isolatedModules, lib, module, moduleResolution, noEmit, skipLibCheck, strict (+3 more)

### Community 5 - "scene.ts"
Cohesion: 0.22
Nodes (9): @babylonjs/core@8.51.2, @babylonjs/core, initEngine(), Settings, createScene(), fitRadius(), load(), reset() (+1 more)

### Community 6 - ".oxlintrc.json"
Cohesion: 0.25
Nodes (7): categories, correctness, env, browser, ignorePatterns, plugins, $schema

### Community 8 - ".oxfmtrc.json"
Cohesion: 0.33
Nodes (5): ignorePatterns, printWidth, $schema, semi, singleQuote

### Community 9 - "Scene Sandbox"
Cohesion: 0.33
Nodes (5): Desarrollo, Recursos, Renderizador, Scene Sandbox, Uso

## Knowledge Gaps
- **1 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `scripts` connect `scripts` to `package.json`?**
  _High betweenness centrality (0.128) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `createScene()` (e.g. with `load()` and `reset()`) actually correct?**
  _`createScene()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.10256410256410256 - nodes in this community are weakly interconnected._
- **Why does `vue` connect `dependencies` to `package.json`, `App.vue`?**
  _High betweenness centrality (0.087) - this node is a cross-community bridge._
- **Should `App.vue` be split into smaller, more focused modules?**
  _Cohesion score 0.08199643493761141 - nodes in this community are weakly interconnected._
- **Why does `lucide-vue-next` connect `dependencies` to `package.json`, `App.vue`?**
  _High betweenness centrality (0.082) - this node is a cross-community bridge._
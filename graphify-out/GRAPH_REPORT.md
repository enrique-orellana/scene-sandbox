# Graph Report - scene-sandbox  (2026-12-24)

## Corpus Check
- 14 files · ~5,123 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 16 file(s) not represented in the graph (top: .glb 11, (none) 2, .lock 1)

## Summary
- 155 nodes · 214 edges · 11 communities
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 5 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `ffbad7b1`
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
- createScene
- .oxfmtrc.json
- Scene Sandbox
- catalog.test.ts

## God Nodes (most connected - your core abstractions)
1. `scripts` - 13 edges
2. `compilerOptions` - 10 edges
3. `createScene()` - 8 edges
4. `closeDrawer()` - 5 edges
5. `Scene Sandbox` - 5 edges
6. `setDrawer()` - 4 edges
7. `setExpanded()` - 4 edges
8. `choose()` - 4 edges
9. `keyboard()` - 4 edges
10. `inspectGLB()` - 4 edges

## Surprising Connections (you probably didn't know these)
- `createScene()` --calls--> `initEngine()`  [EXTRACTED]
  src/render/scene.ts → src/render/engine.ts
- `importFile()` --calls--> `inspectGLB()`  [EXTRACTED]
  src/App.vue → src/catalog.ts

## Import Cycles
- None detected.

## Communities (11 total, 0 thin omitted)

### Community 0 - "package.json"
Cohesion: 0.10
Nodes (27): devDependencies, fallow@4.0.0, oxfmt@0.84.0, oxlint@1.99.0, playwright-core@1.58.2, @types/node@24, typescript@5.9.3, vite@8.4.6 (+19 more)

### Community 1 - "App.vue"
Cohesion: 0.07
Nodes (34): browse(), busy, catalogOpen, changeLayout(), characters, choose(), closeDrawer(), compact (+26 more)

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
Cohesion: 0.19
Nodes (10): @babylonjs/core@8.51.2, @babylonjs/core, initEngine(), defaults, QualityLevel, QualitySettings, Settings, Studio (+2 more)

### Community 6 - ".oxlintrc.json"
Cohesion: 0.25
Nodes (7): categories, correctness, env, browser, ignorePatterns, plugins, $schema

### Community 7 - "createScene"
Cohesion: 0.60
Nodes (6): createScene(), configure(), fitRadius(), load(), preserveFraming(), reset()

### Community 8 - ".oxfmtrc.json"
Cohesion: 0.33
Nodes (5): ignorePatterns, printWidth, $schema, semi, singleQuote

### Community 9 - "Scene Sandbox"
Cohesion: 0.33
Nodes (5): Desarrollo, Recursos, Renderizador, Scene Sandbox, Uso

### Community 10 - "catalog.test.ts"
Cohesion: 0.20
Nodes (5): importFile(), catalog, Character, inspectGLB(), presets

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `scripts` connect `scripts` to `package.json`?**
  _High betweenness centrality (0.118) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `createScene()` (e.g. with `load()` and `reset()`) actually correct?**
  _`createScene()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.0960591133004926 - nodes in this community are weakly interconnected._
- **Why does `vue` connect `dependencies` to `package.json`, `App.vue`?**
  _High betweenness centrality (0.102) - this node is a cross-community bridge._
- **Should `App.vue` be split into smaller, more focused modules?**
  _Cohesion score 0.07112375533428165 - nodes in this community are weakly interconnected._
- **Why does `lucide-vue-next` connect `dependencies` to `package.json`, `App.vue`?**
  _High betweenness centrality (0.098) - this node is a cross-community bridge._
# Document Visual Editor — V1 + V2

## Delivered

- Recursive rendering of the **source** JSON Layout AST in the page editor and the unit tree.
- Component addressing by stable-in-operation JSON paths. No synthetic IDs persisted.
- Paragraphs (multi-run styles), tables, rows, cells, containers (vertical/horizontal), images (placeholder), sections, lists, IF branches (including non-selected), FOR bodies (including rows inside tables), INCLUDE references.
- Slot-sensitive unit insertion through `+ Unit` or buttons inside the tree/page, independently of drag and drop.
- Native HTML5 drag-and-drop from grips in the tree or on the page, to explicit insertion slots. Both views share a relocation command with cycle and type safeguards.
- Existing PropertyInspector, draft saving and publication, JSON panel, server `validate`, `resolve` and PDF/DOCX preview retained.
- All edits modify the existing JSON AST; Canvas and stored payload structures remain unchanged.

## How to test

1. `npm install && npm run dev`, open `http://localhost:3000` with the M8 backend running.
2. Select a template. Click any nested unit on the page; the corresponding node is selected in the tree.
3. Select a section or container and use `+ Unit`. Select a valid type. Save the draft and `validate`.
4. For a table, add a **row** to `rows`. For a row, insert a **cell** into `cells`; ensure `columnWidthsMm` is adjusted accordingly if changing column count.
5. Drag a paragraph using `⠿` into a different container's insertion gap. Confirm `validate`, save, and test PDF.
6. Open scenario with `if/for`; inspect both branches, including inactive ones, and loop bodies.
7. Test read-only version; edit controls and drag-and-drop should be disabled.

## Limits / next milestones

- This is **structural WYSIWYG**, not pixel-accurate rendering. No browser-side pagination engine; server PDF remains authoritative.
- Absolute X/Y movement and element resizing are deferred to V3 because the current Layout model is flow-based.
- Images and INCLUDE content are represented as placeholders/references; content expansion occurs during backend resolution.
- Complex table spanning (`rowSpan`, `colSpan`) is represented structurally but not fully emulated by CSS; the PDF preview is authoritative.
- Visual management of IF branch expressions and FOR parameters is currently through the existing PropertyInspector/JSON inspector; dedicated Jinja designer is V5.
- UI was not built in this execution environment because `node_modules` were unavailable; model tests were run with Node's built-in test runner. Test browser drag/drop against the deployed Nuxt app.

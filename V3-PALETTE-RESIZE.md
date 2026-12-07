# V3 — Delphi-like Unit Palette / Flow Resize and Move

## Palette

The prior modal UnitPicker is no longer used. A permanent categorized palette is shown above the document:

- **Standard**: Paragraph, Container, Section, List
- **Layout**: Table, Row, Cell, Image
- **Jinja**: IF, FOR, Include

Click an item to arm its insertion, then click the `+` button in the appropriate document slot. Double-click an item to insert immediately into a compatible slot of the currently selected unit. HTML5 drag-and-drop from palette to a document insertion line is also supported. Invalid destinations are rejected by `insertUnit` and never modify the document. The original unit reorder DnD remains operational.

Palette selection does **not** change a template. Insert, reorder or resize changes the local JSON AST; saving still requires **Save draft**.

## V3: resize and move

- Select a **Container** or **Image** on the page. Drag the right or bottom square handle to change `format.widthMm` / `format.heightMm`.
- Select a **Table** and drag the right handle to proportionally change its `columnWidthsMm` values, preserving overall column proportions. The renderer's table layout remains responsible for the final appearance.
- Use **↑ / ↓** on a Unit bar to move before/after its siblings. DnD move within/between compatible flow containers remains supported.
- Width and height controls operate in millimeters and account for editor zoom. They are **not absolute positions**.
- Paragraphs, table rows and cells do not support unconstrained resizing; row/cell geometry is defined by their table layout. No absolute `x/y` layout fields are added.
- Existing layout and storage schema are unchanged. The actual PDF/DOCX result must still be verified using backend preview. Exact visual fidelity, pagination and rendered support for explicit height remain backend-dependent.

## Verification

Run `npm test`. 24 node tests exercise AST, palette placement and resize conversions. Browser-based Nuxt build, pointer interaction and server rendering were not run in the packaging environment. Test those before considering V3 complete.

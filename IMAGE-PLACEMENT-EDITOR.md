# Image placement in Property Editor

For Image Unit, choose positioning mode (`inline`, `overlay`, `floating`), anchor, front/behind-text layer, wrap and X/Y offsets in mm. The UI shows renderer-specific limitations; these fields belong to the Layout, not the editor state. The Canvas image preview is schematic; check actual layout using server PDF/DOCX rendering.

To compose several pictures side by side: insert a Container, set direction `horizontal`, insert Image Units into the Container. The sample is `scenarios/50-image-layout-group` in the backend archive.

**Known limits:** PDF floating, page/container overlays, image rotation and opacity currently unsupported. DOCX anchors are not exactly equivalent to PDF. S3 URL may be rendered by backend but not directly in browser.

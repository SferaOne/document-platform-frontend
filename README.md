# Document Visual Editor — V1 + V2

Standalone Nuxt 3 editor for Document Platform M8 REST API. The project lives separately from the Java application.

## Run

```bash
npm install
DOCUMENT_API_URL=http://localhost:8080 npm run dev
```

Open http://localhost:3000. The backend must be running for PostgreSQL template listing / draft persistence and rendering.

## Development

```bash
npm test
npm run build
```

See `V1-V2-IMPLEMENTATION.md` for tested functionality, editing workflow, and limitations. `ROADMAP.md` documents the later V3–V7 work.

## Editing

Use **+ Unit** after selecting a container, a table row or an IF/FOR body. Click a unit in the left tree or on the page to select it. Drag the `⠿` handle to an insertion gap in either pane. Valid targets depend on the source JSON AST collection (`children`, `rows`, `cells`, `body`, `else`). Commands operate on the same draft payload as M8; Preview uses the existing stateless backend endpoint.

The canvas is a structural preview, not an independent renderer. Real pagination, backend expressions, and DOCX/PDF fidelity are checked with the preview actions.

## Property Editor V2.1

Добавлен адаптивный Property Editor с режимом модального окна. Подробности — [PROPERTY-EDITOR.md](PROPERTY-EDITOR.md).


## Workspace V2.2

Компактные панели, скрываемые список шаблонов, дерево и инспектор; масштабирование рабочей области 40–200%. Подробности — [WORKSPACE-V2.2.md](WORKSPACE-V2.2.md).

## V3: component palette and flow geometry

See [V3-PALETTE-RESIZE.md](V3-PALETTE-RESIZE.md) for the Delphi-style permanent component palette, slot insertion, existing move DnD and dimension handles for containers, images and tables. Free absolute positioning is intentionally outside this iteration.

## JSON Layout, Portable Markdown и Typst

Выберите формат в форме **+ Создать шаблон** или в поле **Формат** открытого черновика.
В JSON-режиме доступны Units, Canvas и инспектор. В PMD и Typst доступны исходник Jinja2,
JSON-данные, текстовые фрагменты и панель готового документа. Кнопка **Получить**
разворачивает и проверяет исходник. **Открыть файл** загружает готовый .pmd или .typ.
Кнопки PDF, DOCX, HTML и XLSX в текстовых режимах используют текущий готовый документ,
если он открыт. Сохранение и публикация относятся к шаблону и его данным.

При смене формата существующего JSON-черновика редактор переносит текущий Layout через
`/api/v1/editor/convert/{format}` и показывает предупреждения о различиях вёрстки.
Стартовый пример используется при создании нового шаблона.

Для работы новых режимов backend должен содержать текстовые API и миграцию PostgreSQL V2.
Настройка рендереров и схема описаны в `TEXT-TEMPLATE-FORMATS.md` репозитория
`document-platform-poc`.

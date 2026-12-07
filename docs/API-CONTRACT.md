# Backend integration

**M8 Template API** — `GET /api/v1/templates`, `GET /api/v1/templates/{id}/draft`, `PUT /api/v1/templates/{id}/draft?expectedRevision={revision}`, `GET /api/v1/templates/{id}/versions`, `POST /api/v1/templates/{id}/publish`.

**M9 stateless Editor API** — `POST /api/v1/editor/validate`, `/resolve`, `/render/pdf`, `/render/docx`, body `{payload, data}`. Возврат PDF/DOCX — binary. Nuxt proxy: `/api/backend/*` → `/api/v1/*` через `DOCUMENT_API_URL`.

Не добавлять новые API до выявления необходимости. Для будущего frontend editor понадобятся: capabilities/styles discovery (если backend будет предоставлять), список fragment references для include, JSONPointer диагностика по конкретному unit, без изменений схемы Layout.

Контракт изменится только при введении absolute positioning, если такое решение будет принято для backend и обоих рендереров.

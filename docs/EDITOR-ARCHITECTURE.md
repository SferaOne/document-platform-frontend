# Editor architecture

## Source of truth

`payload = {layout, canvas, style, meta, assets, resources, data}`. Сохранять payload целиком с существующим revision locking. Ни page geometry, ни backend-specific properties не должны автоматически вписываться в `layout`.

## Unit renderer registry

UI registry — `{type → component, inspectorSections, allowedChildCollections, sizePolicy, movePolicy}`. Это **описание поведения редактора**, а не новая публичная схема JSON AST. Render components рекурсивно получают `{node,path,readonly,selection}`.

## Stable selection and editing

Текущее приложение использует array path. Для V1 selection хранить путь как основной контракт, а для DnD использовать временные client-only node IDs (не сериализовать в JSON). Сопоставление после remove/reorder требует явной коррекции paths. Mutation commands с `before/after` обеспечивают undo/redo.

## Mapping view / document

- `paragraph`: runs, wrapping, align, spacing. Экранная высота рассчитывается приблизительно; не фиксировать её в AST.
- `table`: table, row, cell + children; `colSpan`, `rowSpan`; ширины колонок в мм. Не раскладывать merged cells через один лишь CSS без сеточной валидации.
- `container`: vertical/horizontal flow; child tree.
- `if`: показывать все ветви в редакторе, пометить условие, выбранную при resolve подсветить отдельно.
- `for`: показывать единицу шаблона, а не копировать цикл в AST; expanded preview получать с backend.
- `include`: placeholder + source/ref и опциональный read-only resolved preview.
- `image`: width/height согласно контракту, placeholder при отсутствии asset.

## Geometry

Использовать mm для model properties, CSS px — только отображение. `scale = cssPx / mm` вычислять от размеров страницы и zoom. DnD reorder в flow поддерживается независимо от масштаба. Для свободного `position:{xMm,yMm}` backend contract сейчас нет; не вводить произвольный клиентский атрибут.

## Collaboration & safety

Optimistic locking `expectedRevision`, обязательное предупреждение о несохранённых данных, explicit publish, immutable historical snapshot, отдельный client-side undo stack. Валидация source AST — на backend; лёгкие локальные constraints допустимы как UX feedback.

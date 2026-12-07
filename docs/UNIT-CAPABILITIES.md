# Unit / property editor matrix

Таблица — дизайн панелей, а не утверждение, что все свойства уже поддержаны рендерерами. Фактические ключи сверяются с `inspect-styles` / backend validator.

| Unit | Canvas | Inspector | DnD | Resize |
|---|---|---|---|---|
| Section | рамка секции и дети | section properties, дети | reorder внутри parent | Нет без backend |
| Container | flex-like flow | direction, spacing/size если поддержаны | reorder/reparent | Только поддерживаемые размеры |
| Paragraph | rich runs, align | текст, run styles, spacing/indent | reorder/reparent | Нет физической высоты |
| Table | видимая сетка и заголовки | колонки, headerRows, borders/padding | reorder таблицы, ячеек внутри grid по правилам | Колонки/ширина в мм |
| Table cell | nested content | colspan/rowspan, borders/padding | drops inside cell | Зависит от сетки |
| Image | thumbnail/placeholder | src, ширина/высота | reorder/reparent | width/height в мм |
| List | list block | items и формат | reorder/reparent | Нет |
| If | ветки с явными заголовками | branches, test/else | reorder целого блока и дети веток | Нет |
| For | рамка итерации | each/as/body | reorder целого блока и body | Нет |
| Include | ссылка на фрагмент | ref/with | reorder | Нет |

## Jinja visual UX

- **If**: отдельные секции `IF`, `ELIF`, `ELSE`; выражение редактируется в текстовом editor, доступно добавление/удаление ветви. Неисполняемые ветки не исчезают.
- **For**: `each` (путь/выражение коллекции), `as` (alias), `body` (дочерние units), sample data для resolved preview.
- **Include**: picker известного fragment + `with` map, preview зависимости и состояние отсутствующего источника.
- **Interpolation**: inline `{{ ... }}` в text runs с визуальным выделением token и редактированием исходного выражения.
- **Other Jinja tags**: не предоставлять визуальные формы до подтверждения поддержки backend. Unknown tags — read-only/source view с диагностикой, без тихого переписывания.

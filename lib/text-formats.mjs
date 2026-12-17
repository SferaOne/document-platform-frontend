export const templateFormats = [
  { id: 'json', label: 'JSON Layout', extension: 'json' },
  { id: 'pmd', label: 'Portable Markdown', extension: 'pmd' },
  { id: 'typst', label: 'Typst', extension: 'typ' }
]

const starters = {
  pmd: `%PMD-0.1
%PMD:meta
title: Счёт
lang: ru
%PMD:body
# Счёт № {{ data.number | pmd_text }}

::: table
:: column {name=item}
:: column {name=amount type=number decimals=2}

| Позиция | Сумма |
|:--|--:|
{% for row in data.rows %}
| {{ row.name | pmd_text }} | {{ row.amount | format_money }} |
{% endfor %}
:::
%PMD:end
`,
  typst: `#set text(lang: "ru")
= Счёт № #text({{ data.number | typst_string }})

#let rows = (
{% for row in data.rows %}
  ({{ row.name | typst_string }}, {{ row.amount | format_money }}),
{% endfor %}
)
#table(columns: 2, table.header([Позиция], [Сумма]),
  ..rows.map(row => (text(row.at(0)), str(row.at(1)))).flatten())
#metadata((name: "Счёт", rows: (("Позиция", "Сумма"),) + rows)) <xlsx>
`
}

export function startTextPayload(format, previous) {
  return {
    format,
    source: starters[format],
    data: {
      number: '1',
      rows: [{ name: 'Печать', amount: 125.5 }],
      ...previous?.data
    },
    meta: previous?.meta ?? {}
  }
}

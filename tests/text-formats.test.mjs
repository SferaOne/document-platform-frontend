import { test } from 'node:test'
import assert from 'node:assert/strict'
import { startTextPayload, templateFormats } from '../lib/text-formats.mjs'

test('text modes get independent sources and retain JSON data and metadata', () => {
  const previous = { layout: { type: 'section' }, data: { number: '42' }, meta: { language: 'ru' } }
  const pmd = startTextPayload('pmd', previous)
  const typst = startTextPayload('typst', previous)

  assert.deepEqual(templateFormats.map(format => format.id), ['json', 'pmd', 'typst'])
  assert.match(pmd.source, /^%PMD-0\.1\n/)
  assert.match(typst.source, /<xlsx>/)
  for (const payload of [pmd, typst]) {
    assert.equal(payload.data.number, '42')
    assert.deepEqual(payload.meta, previous.meta)
    assert.equal(payload.layout, undefined)
  }
})

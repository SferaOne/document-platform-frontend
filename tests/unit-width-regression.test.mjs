import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const css = readFileSync(new URL('../assets/css/main.css', import.meta.url), 'utf8')
test('nested table slots are no longer flattened by display:contents', () => {
  const patch = css.slice(css.lastIndexOf('/* V3.3.1'))
  assert.match(patch, /\.u-row\s*>\s*\.unit-slots\s*>\s*\.visual-slot\s*\{\s*display:flex;/)
  assert.match(patch, /flex:1 1 0/)
  assert.match(patch, /width:0/)
})
test('units and cells are constrained to printable parent width', () => {
  const patch = css.slice(css.lastIndexOf('/* V3.3.1'))
  assert.match(patch, /\.visual-unit\s*\{\s*width:auto;/)
  assert.match(patch, /max-width:100%/)
  assert.match(patch, /\.u-table,\.u-container,\.u-section,\.u-cell/)
})

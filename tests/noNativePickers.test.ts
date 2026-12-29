import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))

test('use CusPicker or a themed date picker instead of native dropdowns and calendars', () => {
    const files = ['index.html', ...['src', 'public'].flatMap(dir =>
        readdirSync(join(root, dir), { recursive: true, encoding: 'utf8' })
            .filter(name => /\.(vue|html|[jt]sx?|mjs)$/.test(name))
            .map(name => join(dir, name))
    )]
    const native = /<(?:select|datalist)(?=[\s>])|<input\b[^>]*\btype\s*=\s*["']?(?:date|datetime-local|month|week|time)\b|createElement\(\s*['"]select['"]/i
    const violations = files.filter(file => native.test(readFileSync(join(root, file), 'utf8')))
    assert.deepEqual(violations, [])
})

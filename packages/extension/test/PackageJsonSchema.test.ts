import { describe, expect, test } from '@jest/globals'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'

const extensionRoot = join(import.meta.dirname, '..')

// The tests only read nested properties, which toMatchObject and toEqual check at runtime.
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- arbitrary JSON test fixtures
const readJson = async (path: string): Promise<any> => {
  return JSON.parse(await readFile(path, 'utf8'))
}

describe('package.json schema contribution', () => {
  test('is declared in the extension manifest', async () => {
    const manifest = await readJson(join(extensionRoot, 'extension.json'))
    expect(manifest.jsonValidation).toContainEqual({
      fileMatch: 'package.json',
      url: './schemas/package.schema.json',
    })
  })

  test('describes common boolean, integer, and enum options', async () => {
    const schema = await readJson(join(extensionRoot, 'schemas', 'package.schema.json'))
    const { properties } = schema.properties.prettier
    expect(properties.semi).toMatchObject({ type: 'boolean' })
    expect(properties.singleQuote).toMatchObject({ type: 'boolean' })
    expect(properties.printWidth).toMatchObject({ minimum: 0, type: 'integer' })
    expect(properties.trailingComma.enum).toStrictEqual(['all', 'es5', 'none'])
  })
})

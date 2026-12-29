import { expect, jest, test } from '@jest/globals'
import * as FormatSettingsJson from '../src/parts/FormatSettingsJson/FormatSettingsJson.ts'

interface Dependencies {
  readonly formatText: ReturnType<typeof jest.fn<(uri: string, content: string, options: Record<string, unknown>) => Promise<string>>>
  readonly getPreference: ReturnType<typeof jest.fn<(key: string) => Promise<unknown>>>
}

const createDependencies = (preference: unknown, formatted = '{\n  "a": 1\n}\n'): Dependencies => {
  const formatText = jest.fn<(uri: string, content: string, options: Record<string, unknown>) => Promise<string>>()
  formatText.mockResolvedValue(formatted)
  const getPreference = jest.fn<(key: string) => Promise<unknown>>()
  getPreference.mockResolvedValue(preference)
  return { formatText, getPreference }
}

const content = '{"a":1}'

interface Edit {
  readonly endOffset: number
  readonly inserted: string
  readonly startOffset: number
}

const applyEdit = (edit: Edit): string => {
  return content.slice(0, edit.startOffset) + edit.inserted + content.slice(edit.endOffset)
}

test('only the exact user settings URI is handled', () => {
  expect(FormatSettingsJson.isSettingsJsonUri('app:///settings.json')).toBe(true)
  expect(FormatSettingsJson.isSettingsJsonUri('file:///workspace/settings.json')).toBe(false)
  expect(FormatSettingsJson.isSettingsJsonUri('/workspace/settings.json')).toBe(false)
})

test('defaults to enabled when the preference is unset', () => {
  expect(FormatSettingsJson.isEnabled(undefined)).toBe(true)
  expect(FormatSettingsJson.isEnabled(true)).toBe(true)
  expect(FormatSettingsJson.isEnabled(false)).toBe(false)
})

test('formats settings.json with two spaces and no configuration lookup', async () => {
  const dependencies = createDependencies(true)
  const edit = await FormatSettingsJson.formatSettingsJson('app:///settings.json', content, dependencies)
  expect(dependencies.getPreference).toHaveBeenCalledWith('prettier.formatSettingsJson')
  expect(dependencies.formatText).toHaveBeenCalledWith('app:///settings.json', content, { tabWidth: 2, useTabs: false })
  expect(edit).toBeDefined()
  expect(applyEdit(edit!)).toBe('{\n  "a": 1\n}\n')
})

test('leaves settings.json unchanged when the preference is disabled', async () => {
  const dependencies = createDependencies(false)
  await expect(FormatSettingsJson.formatSettingsJson('app:///settings.json', content, dependencies)).resolves.toBeUndefined()
  expect(dependencies.formatText).not.toHaveBeenCalled()
})

test('formats when the preference cannot be read on older hosts', async () => {
  const dependencies = createDependencies(undefined)
  dependencies.getPreference.mockRejectedValue(new Error('unsupported'))
  const edit = await FormatSettingsJson.formatSettingsJson('app:///settings.json', content, dependencies)
  expect(edit).toBeDefined()
  expect(applyEdit(edit!)).toBe('{\n  "a": 1\n}\n')
  expect(dependencies.formatText).toHaveBeenCalledTimes(1)
})

test('returns no edit when the formatted text is identical', async () => {
  const dependencies = createDependencies(true, content)
  const edit = await FormatSettingsJson.formatSettingsJson('app:///settings.json', content, dependencies)
  expect(edit).toBeDefined()
  expect(applyEdit(edit!)).toBe(content)
  expect(edit!.inserted).toBe('')
})

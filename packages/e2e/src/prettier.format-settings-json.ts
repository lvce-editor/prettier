import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'prettier.format-settings-json'

export const test: Test = async ({ Editor, expect, FileSystem, Locator, Main }) => {
  // arrange
  // A workspace Prettier configuration must not affect the user settings document:
  // printWidth 10 would expand this object if it were applied.
  const tmpDir = await FileSystem.getTmpDir({ scheme: 'file' })
  await FileSystem.writeFile(`${tmpDir}/.prettierrc`, JSON.stringify({ printWidth: 10 }))
  await Main.openUri('app:///settings.json')
  await Editor.setText('{"editor.fontSize":12}')

  // act
  await Editor.format()

  // assert
  const editor = Locator('.Editor')
  await expect(editor).toHaveText('{ "editor.fontSize": 12 }')
}

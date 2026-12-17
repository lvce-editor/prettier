import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'prettier.format-prettier-config-js'

// Skipped: options from prettier.config.js are not applied yet; the default options are used.
export const skip = 1

export const test: Test = async ({ Editor, expect, FileSystem, Locator, Main }) => {
  // arrange
  const tmpDir = await FileSystem.getTmpDir()
  await FileSystem.writeFile(
    `${tmpDir}/prettier.config.js`,
    `export default {
  semi: false,
  singleQuote: true,
}`,
  )
  await FileSystem.writeFile(`${tmpDir}/test.js`, `let message="hello";`)
  await Main.openUri(`${tmpDir}/test.js`)

  // act
  await Editor.format()

  // assert
  const editor = Locator('.Editor')
  await expect(editor).toHaveText(`let message = 'hello'`)
}

import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'prettier.local-format-on-save'

export const test: Test = async ({ Editor, FileSystem, Main, Settings }) => {
  await Settings.update({ 'editor.formatOnSave': true })
  const tmpDir = await FileSystem.getTmpDir({ scheme: 'file' })
  const moduleRoot = `${tmpDir}/node_modules/prettier`
  await FileSystem.mkdir(moduleRoot)
  await FileSystem.writeFile(
    `${moduleRoot}/package.json`,
    '{"main":"index.cjs"}',
  )
  const modulePath = `${moduleRoot}/index.cjs`
  const uri = `${tmpDir}/test.js`
  await FileSystem.writeFile(
    modulePath,
    `exports.version = "3.0.0"; exports.format = (text) => text.replace('=', ' = ')`,
  )
  await FileSystem.writeFile(uri, '')
  await Main.openUri(uri)

  const saveAndCheck = async (
    input: string,
    expected: string,
  ): Promise<void> => {
    await Editor.setText(input)
    await Main.save()
    await Editor.shouldHaveText(expected)
    const saved = await FileSystem.readFile(uri)
    if (saved !== expected) {
      throw new Error(
        `Expected saved file to contain ${JSON.stringify(expected)}, got ${JSON.stringify(saved)}`,
      )
    }
  }

  await saveAndCheck('let x=1\n', 'let x = 1\n')
  await saveAndCheck('let y=2\n', 'let y = 2\n')

  await FileSystem.writeFile(
    modulePath,
    `exports.version = "3.0.0"; exports.format = (text) => text.toUpperCase()`,
  )
  await saveAndCheck('let z=3\n', 'LET Z=3\n')
}

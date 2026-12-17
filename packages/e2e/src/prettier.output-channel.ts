import type { Test } from '@lvce-editor/test-with-playwright'

export const name = 'prettier.output-channel'

export const test: Test = async ({ Editor, expect, FileSystem, Locator, Main, Output, Panel }) => {
  const tmpDir = await FileSystem.getTmpDir()
  const uri = `${tmpDir}/output-channel.js`
  await FileSystem.writeFile(uri, 'let  x=1')
  await Main.openUri(uri)
  await Editor.format()
  const editor = Locator('.Editor')
  await expect(editor).toHaveText('let x = 1;')

  await Panel.open('Output')
  await Output.selectChannel('prettier')
  const channelSelect = Locator('[name="output"]')
  await expect(channelSelect).toHaveValue('prettier')
  const outputContent = Locator('.OutputContent')
  await expect(outputContent).toContainText(`formatting ${uri}`)
  await expect(outputContent).toContainText('using bundled Prettier:')
  await expect(outputContent).toContainText('took ')
}

import type { createRpc as CreateRpc } from '@lvce-editor/api'
import type { Rpc } from '@lvce-editor/rpc'
import { expect, jest, test } from '@jest/globals'
import { createFormattingWorker } from '../src/parts/FormattingWorker/FormattingWorker.ts'

const invoke = jest.fn<Rpc['invoke']>()
const createRpc = jest.fn<typeof CreateRpc>()
const { format, transformModule } = createFormattingWorker(createRpc)

test('retries failed startup and shares the worker between concurrent requests', async () => {
  createRpc.mockRejectedValueOnce(new Error('startup failed'))
  await expect(format('/test.js', 'let x=1', {})).rejects.toThrow('startup failed')
  // The worker only uses invoke.
  createRpc.mockResolvedValue({ invoke } as Partial<Rpc> as Rpc)
  invoke.mockResolvedValueOnce('let x = 1;\n').mockResolvedValueOnce('let y = 2\n')
  await expect(Promise.all([format('/test.js', 'let x=1', {}), format('/other.js', 'let y=2', { semi: false })])).resolves.toStrictEqual([
    'let x = 1;\n',
    'let y = 2\n',
  ])
  expect(createRpc).toHaveBeenCalledTimes(2)
  expect(createRpc).toHaveBeenLastCalledWith({
    name: 'Prettier Formatting',
    url: expect.stringContaining('/formattingWorkerMain.js'),
  })
  expect(invoke).toHaveBeenNthCalledWith(1, 'Prettier.format', '/test.js', 'let x=1', {})
  expect(invoke).toHaveBeenNthCalledWith(2, 'Prettier.format', '/other.js', 'let y=2', { semi: false })
  invoke.mockRejectedValueOnce(new Error('syntax error'))
  await expect(format('/test.js', '{', {})).rejects.toThrow('syntax error')
  invoke.mockResolvedValueOnce('let z = 3;\n')
  await expect(format('/test.js', 'let z=3', {})).resolves.toBe('let z = 3;\n')
  expect(createRpc).toHaveBeenCalledTimes(2)
})

test('transforms local modules in the same formatting worker', async () => {
  const transformed = { dependencies: ['./a.js'], source: 'require("./a.js")' }
  invoke.mockResolvedValueOnce(transformed)
  await expect(transformModule('import "./a.js"', '/workspace/index.js')).resolves.toBe(transformed)
  expect(invoke).toHaveBeenLastCalledWith('Prettier.transformModule', 'import "./a.js"', '/workspace/index.js')
  expect(createRpc).toHaveBeenCalledTimes(2)
})

import * as esbuild from 'esbuild'
import { spawn } from 'node:child_process'
import path from 'node:path'
import { root } from './root.ts'

const extension = path.join(root, 'packages', 'extension')
const entryPoint = path.join(extension, 'src', 'prettierMain.ts')
const outdir = path.join(extension, 'dist')

const context = await esbuild.context({
  bundle: true,
  define: {
    PRETTIER_PATH_PREFIX: JSON.stringify('../../../node_modules/prettier'),
  },
  entryPoints: [
    entryPoint,
    path.join(
      root,
      'packages',
      'nodejs-sandbox-worker',
      'src',
      'nodejsSandboxWorkerMain.ts',
    ),
  ],
  entryNames: '[name]',
  external: ['electron', 'node:*'],
  format: 'esm',
  outdir,
  platform: 'browser',
  sourcemap: true,
  target: 'esnext',
})

const formattingWorkerContext = await esbuild.context({
  bundle: true,
  chunkNames: 'formattingWorker-[name]-[hash]',
  define: {
    PRETTIER_PATH_PREFIX: JSON.stringify('../../../node_modules/prettier'),
  },
  entryNames: '[name]',
  entryPoints: [path.join(extension, 'src', 'formattingWorkerMain.ts')],
  external: ['electron', 'node:*'],
  format: 'esm',
  outdir,
  platform: 'browser',
  sourcemap: true,
  splitting: true,
  target: 'esnext',
})

const dispose = async () => {
  await Promise.all([context.dispose(), formattingWorkerContext.dispose()])
}

await Promise.all([context.rebuild(), formattingWorkerContext.rebuild()])
await Promise.all([context.watch(), formattingWorkerContext.watch()])

const server = spawn(
  process.execPath,
  [
    path.join(
      root,
      'node_modules',
      '@lvce-editor',
      'server',
      'bin',
      'server.js',
    ),
    '--only-extension=packages/extension',
    '--test-path=packages/e2e',
  ],
  {
    cwd: root,
    env: {
      ...process.env,
      PORT: process.env.PORT || '3002',
    },
    stdio: 'inherit',
  },
)

const stop = async () => {
  server.kill()
  await dispose()
}

process.on('SIGINT', async () => {
  await stop()
  process.exit(0)
})

process.on('SIGTERM', async () => {
  await stop()
  process.exit(0)
})

server.on('exit', async (code) => {
  await dispose()
  process.exit(code ?? 0)
})

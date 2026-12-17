import { createRpc } from '@lvce-editor/api'
import type { TransformedModule } from '../NodeModuleGraph/NodeModuleGraph.ts'

const workerUrl = new URL('formattingWorkerMain.js', import.meta.url).href

interface FormattingWorker {
  readonly format: (uri: string, content: string, options: Record<string, unknown>) => Promise<string>
  readonly transformModule: (source: string, filename: string) => Promise<TransformedModule>
}

export const createFormattingWorker = (create: typeof createRpc): FormattingWorker => {
  let rpcPromise: ReturnType<typeof createRpc> | undefined

  const createInternal = async (): ReturnType<typeof createRpc> => {
    try {
      return await create({
        name: 'Prettier Formatting',
        url: workerUrl,
      })
    } catch (error) {
      rpcPromise = undefined
      throw error
    }
  }

  const getRpc = (): ReturnType<typeof createRpc> => {
    rpcPromise ||= createInternal()
    return rpcPromise
  }

  return {
    format: async (uri: string, content: string, options: Record<string, unknown>): Promise<string> => {
      const rpc = await getRpc()
      return rpc.invoke('Prettier.format', uri, content, options)
    },
    transformModule: async (source: string, filename: string): Promise<TransformedModule> => {
      const rpc = await getRpc()
      return rpc.invoke('Prettier.transformModule', source, filename)
    },
  }
}

export const { format, transformModule } = createFormattingWorker(createRpc)

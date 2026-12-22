import { WebWorkerRpcClient } from '@lvce-editor/rpc'
import type { TransformedModule } from './parts/NodeModuleGraph/NodeModuleGraph.ts'
import { format } from './parts/BundledFormat/BundledFormat.ts'

const transformModule = async (source: string, filename: string): Promise<TransformedModule> => {
  // Load Babel on demand: bundled formatting never needs it.
  const TransformModule = await import('./parts/TransformModule/TransformModule.ts')
  return TransformModule.transformModule(source, filename)
}

const main = async (): Promise<void> => {
  await WebWorkerRpcClient.create({
    commandMap: {
      'Prettier.format': format,
      'Prettier.transformModule': transformModule,
    },
  })
}

main()

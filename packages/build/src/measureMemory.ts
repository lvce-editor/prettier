import { measureMemory } from '@lvce-editor/measure-memory'
import { playwrightPath, threshold, workerPath } from './measureMemoryConfig.ts'

const main = async () => {
  await measureMemory({
    playwrightPath,
    workerPath,
    threshold,
  })
}

main()

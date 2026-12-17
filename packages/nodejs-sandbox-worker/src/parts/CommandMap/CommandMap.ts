import { formatWithLocalPrettier, loadLocalPrettier } from '../LocalPrettier/LocalPrettier.ts'

export const commandMap: Record<string, (...params: never[]) => unknown> = {
  'NodeJsSandbox.formatWithLocalPrettier': formatWithLocalPrettier,
  'NodeJsSandbox.loadLocalPrettier': loadLocalPrettier,
}

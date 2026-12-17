import type * as PrettierStandalone from 'prettier/standalone'
import * as PrettierModule from '../PrettierModule/PrettierModule.ts'
import * as PrettierModuleId from '../PrettierModuleId/PrettierModuleId.ts'

const Prettier = (await PrettierModule.load(PrettierModuleId.Standalone)) as typeof PrettierStandalone

export const { format } = Prettier

export const { formatWithCursor } = Prettier

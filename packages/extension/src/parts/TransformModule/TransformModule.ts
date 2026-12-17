/* eslint-disable sonarjs/cognitive-complexity */
import { packages, transform } from '@babel/standalone'
import type { TransformedModule } from '../NodeModuleGraph/NodeModuleGraph.ts'

type AstNode = Readonly<Record<string, unknown>>

const isAstNode = (value: unknown): value is AstNode => {
  return typeof value === 'object' && value !== null
}

const getType = (value: unknown): unknown => {
  return isAstNode(value) ? value.type : undefined
}

const getStringValue = (value: unknown): string | undefined => {
  return isAstNode(value) && typeof value.value === 'string' ? value.value : undefined
}

const getSingleStringArgument = (node: AstNode): string | undefined => {
  const args = node.arguments
  return Array.isArray(args) && args.length === 1 ? getStringValue(args[0]) : undefined
}

// Babel is large: keep it out of the extension host bundle and load it only
// in the formatting worker when a workspace Prettier needs transforming.
export const transformModule = (source: string, filename: string): TransformedModule => {
  if (filename.endsWith('.json')) {
    JSON.parse(source)
    return {
      dependencies: [],
      source: `module.exports = ${source}`,
    }
  }
  const isTypeScript = /\.(?:cts|mts|ts)$/.test(filename)
  type ParserPlugins = NonNullable<NonNullable<Parameters<typeof packages.parser.parse>[1]>['plugins']>
  const parserPlugins: ParserPlugins = isTypeScript ? ['typescript'] : ['jsx', 'importAttributes']
  const ast = packages.parser.parse(source, {
    allowAwaitOutsideFunction: true,
    plugins: parserPlugins,
    sourceType: 'unambiguous',
  })
  const dependencies = new Set<string>()
  let requiresTransform = isTypeScript
  const seen = new WeakSet<object>()
  const visit = (value: unknown): void => {
    if (!isAstNode(value) || seen.has(value)) {
      return
    }
    seen.add(value)
    const node = value
    const sourceValue = getStringValue(node.source)
    if (
      typeof node.type === 'string' &&
      ['ExportAllDeclaration', 'ExportDefaultDeclaration', 'ExportNamedDeclaration', 'ImportDeclaration'].includes(node.type)
    ) {
      if (sourceValue !== undefined) {
        dependencies.add(sourceValue)
      }
      requiresTransform = true
    }
    const calleeType = getType(node.callee)
    if (calleeType === 'Import' && node.type === 'CallExpression') {
      requiresTransform = true
    }
    if (node.type === 'ImportExpression') {
      requiresTransform = true
      if (sourceValue !== undefined) {
        dependencies.add(sourceValue)
      }
    }
    const argument = node.type === 'CallExpression' ? getSingleStringArgument(node) : undefined
    const isRequireCall = calleeType === 'Identifier' && isAstNode(node.callee) && node.callee.name === 'require'
    if (argument !== undefined && (isRequireCall || calleeType === 'Import')) {
      dependencies.add(argument)
    }
    for (const child of Object.values(node)) {
      if (Array.isArray(child)) {
        for (const item of child) {
          visit(item)
        }
      } else {
        visit(child)
      }
    }
  }
  visit(ast)
  if (!requiresTransform) {
    return {
      dependencies: [...dependencies],
      source,
    }
  }
  type TransformPlugins = NonNullable<NonNullable<Parameters<typeof transform>[1]>['plugins']>
  const plugins: TransformPlugins = ['transform-modules-commonjs', 'transform-dynamic-import']
  if (isTypeScript) {
    plugins.unshift([
      'transform-typescript',
      {
        allowDeclareFields: true,
      },
    ])
  }
  const result = transform(source, {
    filename,
    parserOpts: {
      allowAwaitOutsideFunction: true,
      plugins: parserPlugins,
    },
    plugins,
    sourceType: 'unambiguous',
  })
  if (typeof result.code !== 'string') {
    throw new TypeError(`Failed to transform ${filename}`)
  }
  return {
    dependencies: [...dependencies],
    source: result.code,
  }
}

/* eslint-disable sonarjs/cognitive-complexity */
import { packages, transform } from '@babel/standalone'
import type { TransformedModule } from '../NodeModuleGraph/NodeModuleGraph.ts'

// Babel is large: keep it out of the extension host bundle and load it only
// in the formatting worker when a workspace Prettier needs transforming.
export const transformModule = (
  source: string,
  filename: string,
): TransformedModule => {
  if (filename.endsWith('.json')) {
    JSON.parse(source)
    return {
      dependencies: [],
      source: `module.exports = ${source}`,
    }
  }
  const isTypeScript = /\.(?:cts|mts|ts)$/.test(filename)
  const parserPlugins = isTypeScript
    ? ['typescript']
    : ['jsx', 'importAttributes']
  const ast = packages.parser.parse(source, {
    allowAwaitOutsideFunction: true,
    plugins: parserPlugins as any,
    sourceType: 'unambiguous',
  })
  const dependencies = new Set<string>()
  let requiresTransform = isTypeScript
  const seen = new WeakSet<object>()
  const visit = (value: unknown): void => {
    if (!value || typeof value !== 'object' || seen.has(value)) {
      return
    }
    seen.add(value)
    const node = value as Record<string, any>
    if (
      [
        'ExportAllDeclaration',
        'ExportDefaultDeclaration',
        'ExportNamedDeclaration',
        'ImportDeclaration',
      ].includes(node.type)
    ) {
      if (typeof node.source?.value === 'string') {
        dependencies.add(node.source.value)
      }
      requiresTransform = true
    }
    if (node.type === 'CallExpression' && node.callee?.type === 'Import') {
      requiresTransform = true
    }
    if (node.type === 'ImportExpression') {
      requiresTransform = true
      if (typeof node.source?.value === 'string') {
        dependencies.add(node.source.value)
      }
    }
    if (
      node.type === 'CallExpression' &&
      node.arguments?.length === 1 &&
      typeof node.arguments[0]?.value === 'string' &&
      ((node.callee?.type === 'Identifier' && node.callee.name === 'require') ||
        node.callee?.type === 'Import')
    ) {
      dependencies.add(node.arguments[0].value)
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
  const plugins: any[] = [
    'transform-modules-commonjs',
    'transform-dynamic-import',
  ]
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
      plugins: parserPlugins as any,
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

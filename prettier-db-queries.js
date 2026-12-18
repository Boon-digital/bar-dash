// Prettier plugin: every step of a db or tx query on its own line
import { doc } from 'prettier'
import { printers } from 'prettier/plugins/estree'

const isStep = (node) => node?.type === 'CallExpression' && node.callee.type === 'MemberExpression'

function countSteps(node) {
  let steps = 0

  while (isStep(node)) {
    steps++
    node = node.callee.object
  }

  return node.type === 'Identifier' && ['db', 'tx'].includes(node.name) ? steps : 0
}

function print(path, options, printChild, args) {
  const printed = printers.estree.print(path, options, printChild, args)

  if (countSteps(path.node) < 2) return printed

  // Prettier offers a one-line and a multi-line version: always take the last one
  const choice = [printed.contents ?? printed].flat().at(-1)
  const onMoreLines = choice?.expandedStates?.at(-1)

  return onMoreLines ? doc.builders.label(printed.label, onMoreLines) : printed
}

export default { printers: { estree: { ...printers.estree, print } } }

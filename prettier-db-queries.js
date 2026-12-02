// A small Prettier plugin: every step of a database query gets its own line. Prettier itself has no setting for this,
// it puts everything that fits on one line.
//
//   db.select().from(users)   becomes   db
//                                         .select()
//                                         .from(users)
//
// Only for queries with two steps or more that start with `db` or `tx`. All other code is formatted as usual
import { doc } from 'prettier'
import { printers } from 'prettier/plugins/estree'

// `.from(users)` is one step: a call of something after a dot
const isStep = (node) => node?.type === 'CallExpression' && node.callee.type === 'MemberExpression'

// db.select().from(users) has 2 steps. Anything that does not start with db or tx has 0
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

  // Prettier made a version on one line and a version on more lines, to choose from later. Always take the last one.
  // No versions to choose from? Then it already uses more lines
  const choice = [printed.contents ?? printed].flat().at(-1)
  const onMoreLines = choice?.expandedStates?.at(-1)

  return onMoreLines ? doc.builders.label(printed.label, onMoreLines) : printed
}

export default { printers: { estree: { ...printers.estree, print } } }

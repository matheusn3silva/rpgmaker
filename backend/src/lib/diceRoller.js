function rollSingle(count, sides, modifier) {
  const rolls = Array.from({ length: count }, () => 1 + Math.floor(Math.random() * sides))
  const total = rolls.reduce((sum, r) => sum + r, 0) + modifier
  return { rolls, modifier, total }
}

function rollDice(notation) {
  const repeatMatch = notation.match(/^(\d+)#d(\d+)([+-]\d+)?$/i)
  const simpleMatch = notation.match(/^(\d+)d(\d+)([+-]\d+)?$/i)

  if (repeatMatch) {
    const times = Number(repeatMatch[1])
    const sides = Number(repeatMatch[2])
    const modifier = repeatMatch[3] ? Number(repeatMatch[3]) : 0

    if (times < 1 || times > 20 || sides < 2 || sides > 100) {
      return null
    }

    const results = Array.from({ length: times }, () => rollSingle(1, sides, modifier))
    return { repeated: true, results }
  }

  if (simpleMatch) {
    const count = Number(simpleMatch[1])
    const sides = Number(simpleMatch[2])
    const modifier = simpleMatch[3] ? Number(simpleMatch[3]) : 0

    if (count < 1 || count > 20 || sides < 2 || sides > 100) {
      return null
    }

    return { repeated: false, ...rollSingle(count, sides, modifier) }
  }

  return null
}

module.exports = { rollDice }
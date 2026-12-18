// Atom-count validation for quantitative equations; descriptive indicator
// relations and incomplete source equations are classified separately by tests.
const subscriptDigits = Object.fromEntries(Array.from("₀₁₂₃₄₅₆₇₈₉", (digit, index) => [digit, String(index)]));

function formulaAtoms(formula) {
  let position = 0;
  function readCount() {
    const start = position;
    while (/\d/.test(formula[position] || "x")) position++;
    return start === position ? 1 : Number(formula.slice(start, position));
  }
  function readGroup() {
    const atoms = {};
    while (position < formula.length && formula[position] !== ")") {
      let fragment;
      if (formula[position] === "(") {
        position++;
        fragment = readGroup();
        if (formula[position++] !== ")") throw new Error(`Unclosed group in ${formula}`);
      } else {
        const symbol = formula.slice(position).match(/^[A-Z][a-z]?/);
        if (!symbol) throw new Error(`Invalid atom in ${formula}`);
        position += symbol[0].length;
        fragment = { [symbol[0]]: 1 };
      }
      const count = readCount();
      for (const [symbol, amount] of Object.entries(fragment)) {
        atoms[symbol] = (atoms[symbol] || 0) + amount * count;
      }
    }
    return atoms;
  }
  const atoms = readGroup();
  if (position !== formula.length) throw new Error(`Unexpected closing group in ${formula}`);
  return atoms;
}

function sideAtoms(side) {
  const atoms = {};
  for (const term of side.split("+")) {
    const parsed = term.trim().match(/^(?:(\d+(?:\/\d+)?)\s*)?([A-Za-z0-9()]+)$/);
    if (!parsed) throw new Error(`Not a quantitative formula: ${term}`);
    const [numerator, denominator] = (parsed[1] || "1").split("/").map(Number);
    const coefficient = denominator ? numerator / denominator : numerator;
    for (const [symbol, count] of Object.entries(formulaAtoms(parsed[2]))) {
      atoms[symbol] = (atoms[symbol] || 0) + count * coefficient;
    }
  }
  return atoms;
}

function equationAtomCounts(equation) {
  const normalized = equation
    .replace(/[₀-₉]/g, (digit) => subscriptDigits[digit])
    .replace(/\s*\((?:dilute|concentrated)\)/g, "")
    .replace(/([→⇌⇄])\([^)]*\)/g, "$1")
    .replace(/[↑↓]/g, "");
  const sides = normalized.split(/[→⇌⇄]/);
  if (sides.length !== 2) throw new Error(`Expected one equation arrow: ${equation}`);
  return { left: sideAtoms(sides[0]), right: sideAtoms(sides[1]) };
}

module.exports = { equationAtomCounts };

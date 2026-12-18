/** Escape all input; equationHtml is rendered as HTML by the equation panel. */
export function escapeEquationText(value: string): string {
  return value.replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[character]!);
}

/** Chemical subscripts are retained as Unicode, without depending on UI CSS. */
export function formatEquationHtml(equation: string): string {
  return `<span class="reaction-equation">${escapeEquationText(equation)}</span>`;
}

export function reactionPairKey(left: string, right: string): string {
  return JSON.stringify([left, right].sort());
}

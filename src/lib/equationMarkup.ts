/** Keep the engine's equation text and its small formatting vocabulary intact. */
export function equationMarkup(html: string): string {
  return html.replace(/<[^>]*>/g, (tag) => {
    if (/^<\/(?:span|sub|sup|strong)>$/i.test(tag)) return tag;
    if (/^<(?:sub|sup|strong|br)\s*\/?>$/i.test(tag)) return tag;
    const span = tag.match(/^<span(?:\s+class=["']([\w\s:-]+)["'])?\s*>$/i);
    return span ? `<span${span[1] ? ` class="${span[1]}"` : ""}>` : "";
  });
}

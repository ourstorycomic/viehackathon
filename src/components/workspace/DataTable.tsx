import React, {
  Children,
  cloneElement,
  isValidElement,
  type ReactElement,
  type ReactNode,
} from "react";

function labelOf(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (isValidElement(node))
    return Children.toArray((node.props as { children?: ReactNode }).children)
      .map(labelOf)
      .join(" ")
      .trim();
  return "";
}
/** Retains a semantic table on desktop and labels each cell when rows stack on mobile. */
export default function DataTable({ children }: { children: ReactNode }) {
  const sections = Children.toArray(children);
  const head = sections.find(
    (node) => isValidElement(node) && node.type === "thead",
  ) as ReactElement<{ children: ReactNode }> | undefined;
  const headerRow = Children.toArray(head?.props.children)[0] as
    ReactElement<{ children: ReactNode }> | undefined;
  const labels = Children.toArray(headerRow?.props.children).map(labelOf);
  const body = sections.map((section) => {
    if (
      !isValidElement<{ children: ReactNode }>(section) ||
      section.type !== "tbody"
    )
      return section;
    return cloneElement(
      section,
      {},
      Children.map(section.props.children, (row) => {
        if (!isValidElement<{ children: ReactNode }>(row)) return row;
        return cloneElement(
          row,
          {},
          Children.map(row.props.children, (cell, index) =>
            isValidElement(cell)
              ? cloneElement(cell as ReactElement<Record<string, unknown>>, {
                  "data-label": labels[index] || "",
                })
              : cell,
          ),
        );
      }),
    );
  });
  return <table className="data-table">{body}</table>;
}

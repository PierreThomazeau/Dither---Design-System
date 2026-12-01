import type { Folder, Node, Root } from "fumadocs-core/page-tree";

import { isPublicDoc } from "@/lib/access";

/** The docs tree as seen without the code: locked pages are not listed; empty folders and sections disappear. */
export function publicTree(root: Root): Root {
  return { ...root, children: filterNodes(root.children), fallback: undefined };
}

function filterNodes(nodes: Node[]): Node[] {
  const kept: Node[] = [];
  for (const n of nodes) {
    if (n.type === "page") {
      if (isPublicDoc(n.url)) kept.push(n);
    } else if (n.type === "folder") {
      const children = filterNodes(n.children);
      const index = n.index && isPublicDoc(n.index.url) ? n.index : undefined;
      if (children.length || index) kept.push({ ...n, children, index } satisfies Folder);
    } else kept.push(n);
  }
  // A separator only stays if a page or folder follows it before the next separator.
  return kept.filter((n, i) => n.type !== "separator" || (kept[i + 1] !== undefined && kept[i + 1].type !== "separator"));
}

/** How many docs pages are locked (for the unlock card). */
export function lockedCount(root: Root) {
  let n = 0;
  const walk = (nodes: Node[]) => {
    for (const x of nodes) {
      if (x.type === "page" && !isPublicDoc(x.url)) n++;
      if (x.type === "folder") {
        if (x.index && !isPublicDoc(x.index.url)) n++;
        walk(x.children);
      }
    }
  };
  walk(root.children);
  return n;
}

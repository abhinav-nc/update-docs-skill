#!/usr/bin/env node
// Checks the project book so a silently broken book never ships.
// Usage: node check-book.mjs [docsDir=docs]   (run from the repo root)
// Checks: every relative link in docs/ resolves; every page under docs/book is listed in Contents.md;
// no page is an orphan (linked from nowhere); each page's nav footer matches the order in Contents.md.
import { readdirSync, readFileSync, existsSync, statSync } from "node:fs";
import { join, dirname, resolve, relative } from "node:path";

const docs = resolve(process.argv[2] ?? "docs");
const book = join(docs, "book");
const errors = [];

// All markdown files under a directory, skipping dot folders.
function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    if (name.startsWith(".")) return [];
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : p.endsWith(".md") ? [p] : [];
  });
}

// Relative markdown links in a file: [text](target) with no scheme, anchor and query stripped.
// Links inside fenced code blocks are ignored.
function linksOf(file) {
  const text = readFileSync(file, "utf8").replace(/```[\s\S]*?```/g, "");
  return [...text.matchAll(/\[[^\]]*\]\(([^)\s]+)\)/g)]
    .map((m) => m[1])
    .filter((t) => !/^([a-z][a-z0-9+.-]*:|#|\/)/i.test(t))
    .map((t) => t.split("#")[0].split("?")[0])
    .filter(Boolean)
    .map((t) => ({ target: t, abs: resolve(dirname(file), decodeURIComponent(t)) }));
}

const rel = (p) => relative(process.cwd(), p);
const allDocs = walk(docs);
const incoming = new Map();

// 1. Every link resolves.
for (const file of allDocs) {
  for (const { target, abs } of linksOf(file)) {
    if (!existsSync(abs)) errors.push(`${rel(file)}: broken link ${target}`);
    else incoming.set(abs, (incoming.get(abs) ?? 0) + 1);
  }
}

// 2-4 only make sense when a book exists.
const contents = join(book, "Contents.md");
if (!existsSync(contents)) {
  errors.push(`${rel(contents)}: missing`);
} else {
  const order = linksOf(contents).map((l) => l.abs).filter((p) => p.startsWith(book + "/") && p.endsWith(".md"));
  const pages = walk(book).filter((p) => p !== contents);

  // 2. Every page is in the contents.
  for (const p of pages) if (!order.includes(p)) errors.push(`${rel(p)}: not listed in Contents.md`);

  // 3. No orphans: each page is linked from some other file (the contents counts).
  for (const p of pages) if (!incoming.get(p)) errors.push(`${rel(p)}: orphan, nothing links to it`);

  // 4. Nav footer matches the contents order: <!-- nav -->← [..](prev) · [..](next) →<!-- /nav -->
  order.forEach((p, i) => {
    if (!existsSync(p)) return;
    const m = readFileSync(p, "utf8").match(/<!-- nav -->([\s\S]*?)<!-- \/nav -->/);
    if (!m) return errors.push(`${rel(p)}: no nav footer`);
    const got = [...m[1].matchAll(/\]\(([^)]+)\)/g)].map((x) => resolve(dirname(p), x[1]));
    const want = [order[i - 1], order[i + 1]].filter(Boolean);
    if (got.join("|") !== want.join("|")) errors.push(`${rel(p)}: nav footer does not match Contents.md order`);
  });
}

if (errors.length) {
  console.error(errors.join("\n"));
  console.error(`\n${errors.length} problem(s) found`);
  process.exit(1);
}
console.log(`book ok: ${allDocs.length} files checked`);

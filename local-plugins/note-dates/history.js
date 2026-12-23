// Derives each note's created and updated dates from git commits.
import { execFileSync } from "node:child_process"
import { createHash } from "node:crypto"

function git(repo, args, input) {
  return execFileSync("git", ["-C", repo, "-c", "core.quotepath=off", ...args], {
    input,
    maxBuffer: 1 << 30,
  })
}

// Two versions of a note count as the same text if they differ only in
// frontmatter, whitespace, where a wikilink points (renames rewrite those), or
// the bylines essays used to have.
function fingerprint(text) {
  const body = text
    .replace(/<p class="essay-byline">.*?<\/p>/g, "")
    .replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/, "")
    .replace(/\[\[([^\]]*)\]\]/g, (_, link) => {
      const [target, alias] = link.split(/\\?\|/)
      return `[[${
        alias ??
        target
          .split("/")
          .pop()
          .replace(/^\d+\. /, "")
      }]]`
    })
    .replace(/\s+/g, "")
  return createHash("sha1").update(body).digest("hex")
}

function fingerprints(repo, ids) {
  const result = new Map()
  if (ids.length === 0) return result
  const out = git(repo, ["cat-file", "--batch"], ids.join("\n") + "\n")
  let pos = 0
  for (const id of ids) {
    const eol = out.indexOf("\n", pos)
    const size = Number(out.subarray(pos, eol).toString().split(" ")[2])
    result.set(id, fingerprint(out.subarray(eol + 1, eol + 1 + size).toString()))
    pos = eol + 1 + size + 1
  }
  return result
}

// Replays the commits in `range` on top of `notes` (path -> {created, updated}),
// carrying each note along through renames and moves.
export function replay(repo, range, notes = new Map()) {
  const log = git(repo, [
    "log",
    "--reverse",
    "--date-order",
    "--no-merges",
    "--raw",
    "--no-abbrev",
    "-M50%",
    "-l0",
    "-z",
    "--format=%x01%aI",
    range,
  ]).toString()

  const changes = []
  for (const commit of log.split("\x01").slice(1)) {
    const [date, ...fields] = commit.split("\0")
    for (let i = 0; i < fields.length;) {
      const meta = fields[i++].trim()
      if (!meta.startsWith(":")) continue
      const [, , oldId, newId, status] = meta.split(" ")
      const from = fields[i++]
      const to = status[0] === "R" || status[0] === "C" ? fields[i++] : from
      if (to.endsWith(".md")) changes.push({ date, oldId, newId, status, from, to })
    }
  }

  const edits = changes.filter((c) => c.status !== "D" && c.status[0] !== "A")
  const prints = fingerprints(repo, [...new Set(edits.flatMap((c) => [c.oldId, c.newId]))])

  // Deleted notes are remembered, so that restoring one keeps its history.
  const deleted = new Map()
  for (const { date, oldId, newId, status, from, to } of changes) {
    if (status === "D") {
      if (notes.has(from)) deleted.set(from, notes.get(from))
      notes.delete(from)
      continue
    }
    const note = notes.get(from) ?? deleted.get(to) ?? { created: date, updated: date }
    const changed = status === "A" || prints.get(oldId) !== prints.get(newId)
    if (status[0] === "R") notes.delete(from)
    notes.set(to, changed ? { ...note, updated: date } : note)
  }
  return notes
}

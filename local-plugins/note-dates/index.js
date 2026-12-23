import { execFileSync } from "node:child_process"
import { readFileSync, realpathSync } from "node:fs"
import path from "node:path"
import { replay } from "./history.js"

// history.json holds the dates of every note as of BASE, mostly taken from the
// private repository the site was published from before that commit.
const BASE = "a612c9c6"

function loadNotes(contentDir) {
  const git = (...args) =>
    execFileSync("git", ["-C", contentDir, ...args])
      .toString()
      .trim()
  if (git("rev-parse", "--is-shallow-repository") === "true") {
    throw new Error("note-dates needs the full git history (fetch-depth: 0 in CI)")
  }
  const root = realpathSync(git("rev-parse", "--show-toplevel"))
  const baseline = JSON.parse(readFileSync(new URL("./history.json", import.meta.url)))
  const notes = replay(root, `${BASE}..HEAD`, new Map(Object.entries(baseline)))
  return { root, notes }
}

export const NoteDates = () => {
  let history
  return {
    name: "NoteDates",
    markdownPlugins(ctx) {
      history ??= loadNotes(ctx.argv.directory)
      return [
        () => (_tree, file) => {
          const source = path.relative(history.root, realpathSync(file.data.filePath))
          const note = history.notes.get(source.split(path.sep).join("/"))
          // `created` / `modified` in a note's frontmatter override the commits.
          const created = file.data.frontmatter?.created ?? note?.created
          const modified = file.data.frontmatter?.modified ?? note?.updated
          // A note that has never been committed has no dates yet.
          if (!created || !modified) return
          file.data.dates = {
            created: new Date(created),
            modified: new Date(modified),
            published: new Date(created),
          }
          file.data.defaultDateType = "modified"
        },
      ]
    },
  }
}

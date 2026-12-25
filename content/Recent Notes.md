---
title: Recent Notes
unlisted: true
---

Every note, most recently updated first.

```base
filters:
  and:
    - file.ext == "md"
    - file.path != "index.md"
formulas:
  note: link(file.path, if(title, title, file.name))
  updated: file.mtime.format("YYYY-MM-DD HH:mm")
properties:
  formula.note:
    displayName: Note
  formula.updated:
    displayName: Updated
  file.tags:
    displayName: Tags
views:
  - type: table
    name: Recently updated
    order:
      - formula.note
      - formula.updated
      - file.tags
    sort:
      - property: file.mtime
        direction: DESC
```

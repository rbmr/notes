---
title: Welcome
---
### Intro

Hi! Welcome to my notes.

The notes are a combination of things I've encountered during my studies, and things I find interesting, although the intersection is quite large :)

I aim to write and organize notes myself, rather than taking the standard route of mirroring a specific course syllabus, or summarizing a textbook chapter-by-chapter.

As it turns out, [[Organizing Knowledge]] is quite difficult. By thinking about how to organize the notes, I am forced to acknowledge the deeper connections between subjects. This process of intentional organization has turned out to be just as important as the initial study.  

> About Me: [mertensrh.com](https://mertensrh.com/)

### Disclaimer

Many of these notes are unfinished or imperfect. They may contain TODOs, typos, or mistakes. That is what makes them notes. They are not intended as replacement for actual books, articles, or lectures.

### Dates

Every note shows when it was created and last updated. Both dates come from commit history. The notes have been in a [public repository](https://github.com/rbmr/notes) since 7 July 2026. Before that, the site was published from a private repository, so earlier dates come from there.

**Created** is the first commit of a note, followed through renames and moves. **Updated** is the last commit that changed its text, so moving or retagging a note does not count. A note that was split off or rewritten from scratch may start over with a new creation date.

### Index

- [[Mathematics]]
- [[Software Development]]
- [[Machine Learning]]
- [[Computer Science]]
- [[Projects]]

### Recent Notes

[[Recent Notes|Show all]]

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
    limit: 10
    order:
      - formula.note
      - formula.updated
      - file.tags
    sort:
      - property: file.mtime
        direction: DESC
```

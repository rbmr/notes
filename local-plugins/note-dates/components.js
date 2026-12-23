import { jsx, jsxs } from "preact/jsx-runtime"

function time(date) {
  const label = date.toLocaleDateString("en-US", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Europe/Amsterdam",
  })
  return jsx("time", { datetime: date.toISOString(), children: label })
}

const Component = ({ fileData, displayClass }) => {
  const { dates, slug } = fileData
  if (!dates || slug === "index") return null
  return jsxs("p", {
    class: [displayClass, "note-dates"].filter(Boolean).join(" "),
    children: ["Created ", time(dates.created), " · Updated ", time(dates.modified)],
  })
}

Component.css = `
.note-dates {
  margin: 0.5rem 0 0;
  font-size: 0.9rem;
  color: var(--darkgray);
  font-family: var(--bodyFont);
}
`

export const NoteDates = () => Component

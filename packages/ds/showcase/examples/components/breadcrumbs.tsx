import { Breadcrumbs } from "../../../src/index.js";
import type { Example } from "../../types.js";

export default [
  {
    name: "Course path",
    render: () => (
      <Breadcrumbs
        items={[
          { label: "Browse", href: "#browse" },
          { label: "Data Science", href: "#data-science" },
          { label: "Programming Foundations", href: "#python" },
          { label: "Week 2: Data structures" },
        ]}
      />
    ),
  },
  {
    name: "Two levels",
    render: () => (
      <Breadcrumbs
        items={[
          { label: "My learning", href: "#learning" },
          { label: "Certificates" },
        ]}
      />
    ),
  },
  {
    // Under a page's h1 that names the record: the trail ends at the parent; the current item is read, not drawn.
    name: "Current item read, not drawn",
    render: () => (
      <Breadcrumbs
        current="hidden"
        items={[
          { label: "Tickets", href: "#tickets" },
          { label: "Invoice lists a delivery twice" },
        ]}
      />
    ),
  },
] satisfies Example[];

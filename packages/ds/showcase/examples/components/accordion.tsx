import { Accordion, AccordionItem, accordionOptions } from "../../../src/index.js";
import type { Example } from "../../types.js";

const FAQ = [
  { id: "cost", q: "How much does the specialization cost?", a: "$49 per month after a 7-day free trial. Cancel anytime; financial aid is available." },
  { id: "time", q: "How long does it take to finish?", a: "Most learners finish in 3 months at 10 hours a week. Deadlines reset if you fall behind." },
  { id: "credit", q: "Can I earn university credit?", a: "Yes. The certificate counts toward the online Master of Data Science at partner universities." },
];

export default [
  {
    name: "Appearances",
    render: () => (
      <div className="showcase-stack">
        {accordionOptions.appearance.map((a) => (
          <Accordion key={a} appearance={a} defaultExpandedKeys={["cost"]}>
            {FAQ.map((f) => (
              <AccordionItem key={f.id} id={f.id} title={f.q}>
                {f.a}
              </AccordionItem>
            ))}
          </Accordion>
        ))}
      </div>
    ),
  },
  {
    name: "States and multiple expanded",
    render: () => (
      <div className="showcase-stack">
        <Accordion allowsMultipleExpanded defaultExpandedKeys={["week1", "week2"]}>
          <AccordionItem id="week1" title="Week 1: Getting started (open)">
            4 videos · 1 reading · 1 practice quiz
          </AccordionItem>
          <AccordionItem id="week2" data-ds-state="hovered" title="Week 2: Cleaning data (open, hovered)">
            6 videos · 2 readings · 1 graded assignment
          </AccordionItem>
          <AccordionItem id="week3" data-ds-state="focusVisible" title="Week 3: Visualising data (focused)">
            5 videos · 1 lab
          </AccordionItem>
          <AccordionItem id="week4" isDisabled title="Week 4: Capstone (locked)">
            Unlocks after week 3.
          </AccordionItem>
        </Accordion>
      </div>
    ),
  },
] satisfies Example[];

import type { Meta, StoryObj } from "@storybook/react-vite";
import examples from "../../showcase/examples/components/grid-item.js";

const meta: Meta = { title: "Components/Grid Item", parameters: { docs: { description: { component: "One cell of a twelve-column Grid that spans several columns, and the whole row on compact screens" } } } };
export default meta;
type Story = StoryObj;

export const SpansOnATwelveColumnGrid: Story = { name: "Spans on a twelve-column grid", render: () => <>{examples[0].render()}</> };
export const EverySpan: Story = { name: "Every span", render: () => <>{examples[1].render()}</> };

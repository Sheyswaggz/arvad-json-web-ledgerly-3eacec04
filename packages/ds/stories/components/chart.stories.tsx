import type { Meta, StoryObj } from "@storybook/react-vite";
import examples from "../../showcase/examples/components/chart.js";

const meta: Meta = { title: "Components/Chart", parameters: { docs: { description: { component: "A few numbers drawn as bars, lines or a donut, with the same numbers in a table" } } } };
export default meta;
type Story = StoryObj;

export const Bars: Story = { name: "Bars", render: () => <>{examples[0].render()}</> };
export const Lines: Story = { name: "Lines", render: () => <>{examples[1].render()}</> };
export const NarrowChartsWithLongValueLabels: Story = { name: "Narrow charts with long value labels", render: () => <>{examples[2].render()}</> };
export const Donut: Story = { name: "Donut", render: () => <>{examples[3].render()}</> };
export const Loading: Story = { name: "Loading", render: () => <>{examples[4].render()}</> };

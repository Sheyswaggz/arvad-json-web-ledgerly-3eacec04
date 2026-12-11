import type { Meta, StoryObj } from "@storybook/react-vite";
import examples from "../../showcase/examples/components/button.js";

const meta: Meta = { title: "Components/Button", parameters: { docs: { description: { component: "Starts an action; the label says what happens" } } } };
export default meta;
type Story = StoryObj;

export const Emphases: Story = { name: "Emphases", render: () => <>{examples[0].render()}</> };
export const States: Story = { name: "States", render: () => <>{examples[1].render()}</> };
export const IconsAndSizes: Story = { name: "Icons and sizes", render: () => <>{examples[2].render()}</> };
export const LinkButtons: Story = { name: "Link buttons", render: () => <>{examples[3].render()}</> };
export const SizesOfEachEmphasis: Story = { name: "Sizes of each emphasis", render: () => <>{examples[4].render()}</> };

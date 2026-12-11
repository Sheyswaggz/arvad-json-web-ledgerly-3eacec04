import type { Meta, StoryObj } from "@storybook/react-vite";
import examples from "../../showcase/examples/components/combo-box.js";

const meta: Meta = { title: "Components/Combo Box", parameters: { docs: { description: { component: "Picks one option from a long list by typing to filter it: university, skill, city" } } } };
export default meta;
type Story = StoryObj;

export const Filtering: Story = { name: "Filtering", render: () => <>{examples[0].render()}</> };
export const States: Story = { name: "States", render: () => <>{examples[1].render()}</> };
export const Loading: Story = { name: "Loading", render: () => <>{examples[2].render()}</> };

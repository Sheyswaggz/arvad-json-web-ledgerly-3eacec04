import type { Meta, StoryObj } from "@storybook/react-vite";
import examples from "../../showcase/examples/compositions/action-bar.js";

const meta: Meta = { title: "Compositions/Action Bar", parameters: { docs: { description: { component: "A sticky bottom region with the page's main actions and a price or count summary" } } } };
export default meta;
type Story = StoryObj;

export const Configured: Story = { name: "Configured", render: () => <>{examples[0].render()}</> };
export const Styles: Story = { name: "Styles", render: () => <>{examples[1].render()}</> };
export const Arrangements: Story = { name: "Arrangements", render: () => <>{examples[2].render()}</> };

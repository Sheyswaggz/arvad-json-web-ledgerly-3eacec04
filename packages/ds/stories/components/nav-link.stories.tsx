import type { Meta, StoryObj } from "@storybook/react-vite";
import examples from "../../showcase/examples/components/nav-link.js";

const meta: Meta = { title: "Components/Nav Link", parameters: { docs: { description: { component: "A link in site or app navigation; marks the current page" } } } };
export default meta;
type Story = StoryObj;

export const HeaderLinks: Story = { name: "Header links", render: () => <>{examples[0].render()}</> };
export const States: Story = { name: "States", render: () => <>{examples[1].render()}</> };
export const Sizes: Story = { name: "Sizes", render: () => <>{examples[2].render()}</> };

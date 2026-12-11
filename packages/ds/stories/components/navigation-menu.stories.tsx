import type { Meta, StoryObj } from "@storybook/react-vite";
import examples from "../../showcase/examples/components/navigation-menu.js";

const meta: Meta = { title: "Components/Navigation Menu", parameters: { docs: { description: { component: "The site header's mega menu: disclosure buttons that open panels of grouped links" } } } };
export default meta;
type Story = StoryObj;

export const OpenPanel: Story = { name: "Open panel", render: () => <>{examples[0].render()}</> };
export const Closed: Story = { name: "Closed", render: () => <>{examples[1].render()}</> };

import type { Meta, StoryObj } from "@storybook/react-vite";
import examples from "../../showcase/examples/components/drawer.js";

const meta: Meta = { title: "Components/Drawer", parameters: { docs: { description: { component: "A modal side panel for filters, settings or details beside the page" } } } };
export default meta;
type Story = StoryObj;

export const Sides: Story = { name: "Sides", render: () => <>{examples[0].render()}</> };

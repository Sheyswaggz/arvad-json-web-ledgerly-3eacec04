import type { Meta, StoryObj } from "@storybook/react-vite";
import examples from "../../showcase/examples/components/menu.js";

const meta: Meta = { title: "Components/Menu", parameters: { docs: { description: { component: "A list of actions or options in a popover, opened from a button" } } } };
export default meta;
type Story = StoryObj;

export const Actions: Story = { name: "Actions", render: () => <>{examples[0].render()}</> };
export const SectionsAndSelection: Story = { name: "Sections and selection", render: () => <>{examples[1].render()}</> };
export const TriggerAndSubmenu: Story = { name: "Trigger and submenu", render: () => <>{examples[2].render()}</> };

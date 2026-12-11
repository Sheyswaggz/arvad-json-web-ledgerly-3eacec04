import type { Meta, StoryObj } from "@storybook/react-vite";
import examples from "../../showcase/examples/components/popover.js";

const meta: Meta = { title: "Components/Popover", parameters: { docs: { description: { component: "A small panel anchored to its trigger with extra detail or a quick setting" } } } };
export default meta;
type Story = StoryObj;

export const Content: Story = { name: "Content", render: () => <>{examples[0].render()}</> };
export const Trigger: Story = { name: "Trigger", render: () => <>{examples[1].render()}</> };

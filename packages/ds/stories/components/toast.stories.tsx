import type { Meta, StoryObj } from "@storybook/react-vite";
import examples from "../../showcase/examples/components/toast.js";

const meta: Meta = { title: "Components/Toast", parameters: { docs: { description: { component: "A brief message about an action just taken, with at most one action such as Undo" } } } };
export default meta;
type Story = StoryObj;

export const Tones: Story = { name: "Tones", render: () => <>{examples[0].render()}</> };
export const Undo: Story = { name: "Undo", render: () => <>{examples[1].render()}</> };

import type { Meta, StoryObj } from "@storybook/react-vite";
import examples from "../../showcase/examples/components/code-field.js";

const meta: Meta = { title: "Components/Code Field", parameters: { docs: { description: { component: "Takes a short one-time code, such as the 6-digit code from a verification email" } } } };
export default meta;
type Story = StoryObj;

export const Verification: Story = { name: "Verification", render: () => <>{examples[0].render()}</> };
export const States: Story = { name: "States", render: () => <>{examples[1].render()}</> };

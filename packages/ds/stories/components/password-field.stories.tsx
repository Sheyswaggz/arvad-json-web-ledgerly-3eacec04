import type { Meta, StoryObj } from "@storybook/react-vite";
import examples from "../../showcase/examples/components/password-field.js";

const meta: Meta = { title: "Components/Password Field", parameters: { docs: { description: { component: "Takes a password, with a button that shows or hides what was typed" } } } };
export default meta;
type Story = StoryObj;

export const SignIn: Story = { name: "Sign in", render: () => <>{examples[0].render()}</> };
export const States: Story = { name: "States", render: () => <>{examples[1].render()}</> };

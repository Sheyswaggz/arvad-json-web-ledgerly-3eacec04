import type { Meta, StoryObj } from "@storybook/react-vite";
import examples from "../../showcase/examples/components/form.js";

const meta: Meta = { title: "Components/Form", parameters: { docs: { description: { component: "Groups fields and submits them; a failed submit shows a focused error summary linking to each field" } } } };
export default meta;
type Story = StoryObj;

export const Submit: Story = { name: "Submit", render: () => <>{examples[0].render()}</> };
export const ErrorSummary: Story = { name: "Error summary", render: () => <>{examples[1].render()}</> };

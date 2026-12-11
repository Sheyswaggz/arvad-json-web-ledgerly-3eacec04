import type { Meta, StoryObj } from "@storybook/react-vite";
import examples from "../../showcase/examples/components/text.js";

const meta: Meta = { title: "Components/Text", parameters: { docs: { description: { component: "Running text in one of the system's type roles and text tones" } } } };
export default meta;
type Story = StoryObj;

export const Roles: Story = { name: "Roles", render: () => <>{examples[0].render()}</> };
export const Tones: Story = { name: "Tones", render: () => <>{examples[1].render()}</> };
export const ParagraphTruncationAndAlignment: Story = { name: "Paragraph, truncation and alignment", render: () => <>{examples[2].render()}</> };

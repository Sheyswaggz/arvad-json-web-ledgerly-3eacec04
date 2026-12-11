import type { Meta, StoryObj } from "@storybook/react-vite";
import examples from "../../showcase/examples/components/text-area.js";

const meta: Meta = { title: "Components/Text Area", parameters: { docs: { description: { component: "Collects a longer free-text value: a review, a question for the instructor, a cover note" } } } };
export default meta;
type Story = StoryObj;

export const Count: Story = { name: "Count", render: () => <>{examples[0].render()}</> };
export const States: Story = { name: "States", render: () => <>{examples[1].render()}</> };

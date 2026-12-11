import type { Meta, StoryObj } from "@storybook/react-vite";
import examples from "../../showcase/examples/components/progress-bar.js";

const meta: Meta = { title: "Components/Progress Bar", parameters: { docs: { description: { component: "Shows how far a task, an upload or a course has progressed" } } } };
export default meta;
type Story = StoryObj;

export const SizesAndTones: Story = { name: "Sizes and tones", render: () => <>{examples[0].render()}</> };
export const IndeterminateAndUnlabelled: Story = { name: "Indeterminate and unlabelled", render: () => <>{examples[1].render()}</> };

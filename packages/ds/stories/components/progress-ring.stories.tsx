import type { Meta, StoryObj } from "@storybook/react-vite";
import examples from "../../showcase/examples/components/progress-ring.js";

const meta: Meta = { title: "Components/Progress Ring", parameters: { docs: { description: { component: "Shows progress as a ring, for compact places such as tiles and list rows" } } } };
export default meta;
type Story = StoryObj;

export const SizesAndTones: Story = { name: "Sizes and tones", render: () => <>{examples[0].render()}</> };

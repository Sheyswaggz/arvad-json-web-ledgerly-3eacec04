import type { Meta, StoryObj } from "@storybook/react-vite";
import examples from "../../showcase/examples/components/loading-indicator.js";

const meta: Meta = { title: "Components/Loading Indicator", parameters: { docs: { description: { component: "Shows that content is loading when the wait has no known length" } } } };
export default meta;
type Story = StoryObj;

export const Sizes: Story = { name: "Sizes", render: () => <>{examples[0].render()}</> };
export const Layouts: Story = { name: "Layouts", render: () => <>{examples[1].render()}</> };

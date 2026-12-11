import type { Meta, StoryObj } from "@storybook/react-vite";
import examples from "../../showcase/examples/components/meter.js";

const meta: Meta = { title: "Components/Meter", parameters: { docs: { description: { component: "Shows a measured amount within a known range: storage used, a quota, a score" } } } };
export default meta;
type Story = StoryObj;

export const TonesAndSizes: Story = { name: "Tones and sizes", render: () => <>{examples[0].render()}</> };
export const Loading: Story = { name: "Loading", render: () => <>{examples[1].render()}</> };

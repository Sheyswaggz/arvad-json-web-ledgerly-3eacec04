import type { Meta, StoryObj } from "@storybook/react-vite";
import examples from "../../showcase/examples/components/tooltip.js";

const meta: Meta = { title: "Components/Tooltip", parameters: { docs: { description: { component: "A short hint about a control, shown on hover and keyboard focus" } } } };
export default meta;
type Story = StoryObj;

export const Open: Story = { name: "Open", render: () => <>{examples[0].render()}</> };
export const OnHoverAndFocus: Story = { name: "On hover and focus", render: () => <>{examples[1].render()}</> };

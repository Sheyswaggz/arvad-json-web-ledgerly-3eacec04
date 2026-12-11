import type { Meta, StoryObj } from "@storybook/react-vite";
import examples from "../../showcase/examples/components/box.js";

const meta: Meta = { title: "Components/Box", parameters: { docs: { description: { component: "A neutral container: padding, an optional border and corner, in the colours around it" } } } };
export default meta;
type Story = StoryObj;

export const BordersAndBackgrounds: Story = { name: "Borders and backgrounds", render: () => <>{examples[0].render()}</> };
export const Padding: Story = { name: "Padding", render: () => <>{examples[1].render()}</> };

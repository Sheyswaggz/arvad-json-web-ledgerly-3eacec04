import type { Meta, StoryObj } from "@storybook/react-vite";
import examples from "../../showcase/examples/components/surface.js";

const meta: Meta = { title: "Components/Surface", parameters: { docs: { description: { component: "A region in another colour context: inverse, brand, sunken or the default" } } } };
export default meta;
type Story = StoryObj;

export const Surfaces: Story = { name: "Surfaces", render: () => <>{examples[0].render()}</> };
export const PaddingAndCorners: Story = { name: "Padding and corners", render: () => <>{examples[1].render()}</> };

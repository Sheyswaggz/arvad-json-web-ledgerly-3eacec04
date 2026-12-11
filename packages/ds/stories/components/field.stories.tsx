import type { Meta, StoryObj } from "@storybook/react-vite";
import examples from "../../showcase/examples/components/field.js";

const meta: Meta = { title: "Components/Field", parameters: { docs: { description: { component: "The shared frame of an input: label, necessity indicator, control box, description and error" } } } };
export default meta;
type Story = StoryObj;

export const OneHeightPerRowOfControls: Story = { name: "One height per row of controls", render: () => <>{examples[0].render()}</> };
export const Anatomy: Story = { name: "Anatomy", render: () => <>{examples[1].render()}</> };

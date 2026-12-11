import type { Meta, StoryObj } from "@storybook/react-vite";
import examples from "../../showcase/examples/components/button-group.js";

const meta: Meta = { title: "Components/Button Group", parameters: { docs: { description: { component: "Lays out related actions together: a form's Cancel and Save, a card's actions" } } } };
export default meta;
type Story = StoryObj;

export const Alignment: Story = { name: "Alignment", render: () => <>{examples[0].render()}</> };
export const Vertical: Story = { name: "Vertical", render: () => <>{examples[1].render()}</> };

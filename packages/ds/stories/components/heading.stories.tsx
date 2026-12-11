import type { Meta, StoryObj } from "@storybook/react-vite";
import examples from "../../showcase/examples/components/heading.js";

const meta: Meta = { title: "Components/Heading", parameters: { docs: { description: { component: "A section heading whose level and visual role are set separately" } } } };
export default meta;
type Story = StoryObj;

export const RolesAtOneLevel: Story = { name: "Roles at one level", render: () => <>{examples[0].render()}</> };
export const Tones: Story = { name: "Tones", render: () => <>{examples[1].render()}</> };

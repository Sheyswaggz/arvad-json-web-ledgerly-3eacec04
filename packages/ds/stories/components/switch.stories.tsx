import type { Meta, StoryObj } from "@storybook/react-vite";
import examples from "../../showcase/examples/components/switch.js";

const meta: Meta = { title: "Components/Switch", parameters: { docs: { description: { component: "Turns a setting on or off immediately: autoplay, dark captions, notifications" } } } };
export default meta;
type Story = StoryObj;

export const Layouts: Story = { name: "Layouts", render: () => <>{examples[0].render()}</> };
export const States: Story = { name: "States", render: () => <>{examples[1].render()}</> };

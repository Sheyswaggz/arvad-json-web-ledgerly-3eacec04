import type { Meta, StoryObj } from "@storybook/react-vite";
import examples from "../../showcase/examples/components/link.js";

const meta: Meta = { title: "Components/Link", parameters: { docs: { description: { component: "Navigates to another page, section or site; the text says where it goes" } } } };
export default meta;
type Story = StoryObj;

export const Standalone: Story = { name: "Standalone", render: () => <>{examples[0].render()}</> };
export const Inline: Story = { name: "Inline", render: () => <>{examples[1].render()}</> };
export const States: Story = { name: "States", render: () => <>{examples[2].render()}</> };

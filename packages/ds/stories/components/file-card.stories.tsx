import type { Meta, StoryObj } from "@storybook/react-vite";
import examples from "../../showcase/examples/components/file-card.js";

const meta: Meta = { title: "Components/File Card", parameters: { docs: { description: { component: "A file in a list of attachments or uploads: what it is, how large, and whether it has arrived" } } } };
export default meta;
type Story = StoryObj;

export const States: Story = { name: "States", render: () => <>{examples[0].render()}</> };
export const LongName: Story = { name: "Long name", render: () => <>{examples[1].render()}</> };
export const Loading: Story = { name: "Loading", render: () => <>{examples[2].render()}</> };

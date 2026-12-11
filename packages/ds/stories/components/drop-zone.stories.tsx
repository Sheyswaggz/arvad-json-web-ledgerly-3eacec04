import type { Meta, StoryObj } from "@storybook/react-vite";
import examples from "../../showcase/examples/components/drop-zone.js";

const meta: Meta = { title: "Components/Drop Zone", parameters: { docs: { description: { component: "An area to drop files on, with a button that picks the same files from the device" } } } };
export default meta;
type Story = StoryObj;

export const DropOrBrowse: Story = { name: "Drop or browse", render: () => <>{examples[0].render()}</> };
export const States: Story = { name: "States", render: () => <>{examples[1].render()}</> };

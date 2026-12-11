import type { Meta, StoryObj } from "@storybook/react-vite";
import examples from "../../showcase/examples/components/split-view.js";

const meta: Meta = { title: "Components/Split View", parameters: { docs: { description: { component: "A list beside the detail of the item chosen in it; one pane at a time on phones" } } } };
export default meta;
type Story = StoryObj;

export const MessageOpen: Story = { name: "Message open", render: () => <>{examples[0].render()}</> };
export const NothingOpen: Story = { name: "Nothing open", render: () => <>{examples[1].render()}</> };

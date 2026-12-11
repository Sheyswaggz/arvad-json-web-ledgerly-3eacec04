import type { Meta, StoryObj } from "@storybook/react-vite";
import examples from "../../showcase/examples/components/banner.js";

const meta: Meta = { title: "Components/Banner", parameters: { docs: { description: { component: "A page-level message about the whole product or account, shown under the header" } } } };
export default meta;
type Story = StoryObj;

export const Tones: Story = { name: "Tones", render: () => <>{examples[0].render()}</> };
export const MessageOnly: Story = { name: "Message only", render: () => <>{examples[1].render()}</> };

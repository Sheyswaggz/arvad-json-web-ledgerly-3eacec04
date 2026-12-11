import type { Meta, StoryObj } from "@storybook/react-vite";
import examples from "../../showcase/examples/components/sheet.js";

const meta: Meta = { title: "Components/Sheet", parameters: { docs: { description: { component: "A modal bottom panel for a short set of options or a quick task" } } } };
export default meta;
type Story = StoryObj;

export const DownloadOptions: Story = { name: "Download options", render: () => <>{examples[0].render()}</> };
export const Share: Story = { name: "Share", render: () => <>{examples[1].render()}</> };

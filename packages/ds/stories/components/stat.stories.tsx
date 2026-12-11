import type { Meta, StoryObj } from "@storybook/react-vite";
import examples from "../../showcase/examples/components/stat.js";

const meta: Meta = { title: "Components/Stat", parameters: { docs: { description: { component: "A key figure with its label and its change since the last period" } } } };
export default meta;
type Story = StoryObj;

export const DashboardRowinCards: Story = { name: "Dashboard row (in cards)", render: () => <>{examples[0].render()}</> };
export const SizesAndAlignment: Story = { name: "Sizes and alignment", render: () => <>{examples[1].render()}</> };
export const Loading: Story = { name: "Loading", render: () => <>{examples[2].render()}</> };

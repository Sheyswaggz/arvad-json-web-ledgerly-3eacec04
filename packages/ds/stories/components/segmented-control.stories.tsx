import type { Meta, StoryObj } from "@storybook/react-vite";
import examples from "../../showcase/examples/components/segmented-control.js";

const meta: Meta = { title: "Components/Segmented Control", parameters: { docs: { description: { component: "Two to five options of which exactly one is chosen, shown side by side: a view switch" } } } };
export default meta;
type Story = StoryObj;

export const ViewSwitch: Story = { name: "View switch", render: () => <>{examples[0].render()}</> };
export const TextOnlyOneDisabled: Story = { name: "Text only, one disabled", render: () => <>{examples[1].render()}</> };

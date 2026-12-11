import type { Meta, StoryObj } from "@storybook/react-vite";
import examples from "../../showcase/examples/components/checkbox-group.js";

const meta: Meta = { title: "Components/Checkbox Group", parameters: { docs: { description: { component: "Picks any number of options from a short list: topics to follow, days of the week" } } } };
export default meta;
type Story = StoryObj;

export const Topics: Story = { name: "Topics", render: () => <>{examples[0].render()}</> };
export const InvalidAndDisabled: Story = { name: "Invalid and disabled", render: () => <>{examples[1].render()}</> };

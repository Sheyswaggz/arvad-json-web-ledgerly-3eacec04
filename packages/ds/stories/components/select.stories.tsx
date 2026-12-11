import type { Meta, StoryObj } from "@storybook/react-vite";
import examples from "../../showcase/examples/components/select.js";

const meta: Meta = { title: "Components/Select", parameters: { docs: { description: { component: "Picks one option from a list in a popover: country, course language, sort order" } } } };
export default meta;
type Story = StoryObj;

export const Choices: Story = { name: "Choices", render: () => <>{examples[0].render()}</> };
export const States: Story = { name: "States", render: () => <>{examples[1].render()}</> };
export const Options: Story = { name: "Options", render: () => <>{examples[2].render()}</> };
export const Loading: Story = { name: "Loading", render: () => <>{examples[3].render()}</> };

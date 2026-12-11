import type { Meta, StoryObj } from "@storybook/react-vite";
import examples from "../../showcase/examples/components/list-box.js";

const meta: Meta = { title: "Components/List Box", parameters: { docs: { description: { component: "A list of options to select one or several from, always visible" } } } };
export default meta;
type Story = StoryObj;

export const SingleSelectionWithDescriptions: Story = { name: "Single selection with descriptions", render: () => <>{examples[0].render()}</> };
export const MultipleSelectionAndStates: Story = { name: "Multiple selection and states", render: () => <>{examples[1].render()}</> };
export const SomeOptionsWithAnIconAReservedColumn: Story = { name: "Some options with an icon: a reserved column", render: () => <>{examples[2].render()}</> };
export const Loading: Story = { name: "Loading", render: () => <>{examples[3].render()}</> };

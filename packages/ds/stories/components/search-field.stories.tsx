import type { Meta, StoryObj } from "@storybook/react-vite";
import examples from "../../showcase/examples/components/search-field.js";

const meta: Meta = { title: "Components/Search Field", parameters: { docs: { description: { component: "Takes a search query: courses, lessons, help articles" } } } };
export default meta;
type Story = StoryObj;

export const Query: Story = { name: "Query", render: () => <>{examples[0].render()}</> };
export const States: Story = { name: "States", render: () => <>{examples[1].render()}</> };

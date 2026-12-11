import type { Meta, StoryObj } from "@storybook/react-vite";
import examples from "../../showcase/examples/components/pagination.js";

const meta: Meta = { title: "Components/Pagination", parameters: { docs: { description: { component: "Moves between pages of a long list of results" } } } };
export default meta;
type Story = StoryObj;

export const SearchResults: Story = { name: "Search results", render: () => <>{examples[0].render()}</> };
export const FirstAndLastPage: Story = { name: "First and last page", render: () => <>{examples[1].render()}</> };

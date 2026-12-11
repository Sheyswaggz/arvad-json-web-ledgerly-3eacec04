import type { Meta, StoryObj } from "@storybook/react-vite";
import examples from "../../showcase/examples/templates/list.js";

const meta: Meta = { title: "Templates/List", parameters: { docs: { description: { component: "A browsable collection: filters, sort, search, results, selection, loading, empty and error states, pagination" } } } };
export default meta;
type Story = StoryObj;

export const AmaraOkafor: Story = { name: "Amara Okafor", render: () => <>{examples[0].render()}</> };
export const ListWithFilters: Story = { name: "List with filters", render: () => <>{examples[1].render()}</> };
export const Cards: Story = { name: "Cards", render: () => <>{examples[2].render()}</> };
export const SelectionMode: Story = { name: "Selection mode", render: () => <>{examples[3].render()}</> };
export const Loading: Story = { name: "Loading", render: () => <>{examples[4].render()}</> };
export const Empty: Story = { name: "Empty", render: () => <>{examples[5].render()}</> };
export const Error: Story = { name: "Error", render: () => <>{examples[6].render()}</> };

import type { Meta, StoryObj } from "@storybook/react-vite";
import examples from "../../showcase/examples/templates/search.js";

const meta: Meta = { title: "Templates/Search", parameters: { docs: { description: { component: "Search: recent and popular searches, results grouped by type, and a no-results state with a recovery action" } } } };
export default meta;
type Story = StoryObj;

export const AmaraOkafor: Story = { name: "Amara Okafor", render: () => <>{examples[0].render()}</> };
export const Results: Story = { name: "Results", render: () => <>{examples[1].render()}</> };
export const BeforeTyping: Story = { name: "Before typing", render: () => <>{examples[2].render()}</> };
export const NoResults: Story = { name: "No results", render: () => <>{examples[3].render()}</> };
export const CommandPalette: Story = { name: "Command palette", render: () => <>{examples[4].render()}</> };
export const Loading: Story = { name: "Loading", render: () => <>{examples[5].render()}</> };

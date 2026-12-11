import type { Meta, StoryObj } from "@storybook/react-vite";
import examples from "../../showcase/examples/components/command-palette.js";

const meta: Meta = { title: "Components/Command Palette", parameters: { docs: { description: { component: "A modal search over pages and actions, opened from the keyboard" } } } };
export default meta;
type Story = StoryObj;

export const BeforeTyping: Story = { name: "Before typing", render: () => <>{examples[0].render()}</> };
export const Results: Story = { name: "Results", render: () => <>{examples[1].render()}</> };
export const NoResults: Story = { name: "No results", render: () => <>{examples[2].render()}</> };
export const SearchDrivenByTheApp: Story = { name: "Search driven by the app", render: () => <>{examples[3].render()}</> };

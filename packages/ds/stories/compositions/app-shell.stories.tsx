import type { Meta, StoryObj } from "@storybook/react-vite";
import examples from "../../showcase/examples/compositions/app-shell.js";

const meta: Meta = { title: "Compositions/App Shell", parameters: { docs: { description: { component: "The page frame: skip link, header, navigation by breakpoint, main content, action bar and footer" } } } };
export default meta;
type Story = StoryObj;

export const Shell: Story = { name: "Shell", render: () => <>{examples[0].render()}</> };
export const AmaraOkafor: Story = { name: "Amara Okafor", render: () => <>{examples[1].render()}</> };
export const AppWithGroupedNavigation: Story = { name: "App with grouped navigation", render: () => <>{examples[2].render()}</> };
export const TomsRivera: Story = { name: "Tomás Rivera", render: () => <>{examples[3].render()}</> };
export const PageActions: Story = { name: "Page actions", render: () => <>{examples[4].render()}</> };
export const TomsRivera2: Story = { name: "Tomás Rivera", render: () => <>{examples[5].render()}</> };
export const FocusedFlow: Story = { name: "Focused flow", render: () => <>{examples[6].render()}</> };
export const TomsRivera22: Story = { name: "Tomás Rivera", render: () => <>{examples[7].render()}</> };
export const AppWithManyModules: Story = { name: "App with many modules", render: () => <>{examples[8].render()}</> };
export const TomsRivera222: Story = { name: "Tomás Rivera", render: () => <>{examples[9].render()}</> };

import type { Meta, StoryObj } from "@storybook/react-vite";
import examples from "../../showcase/examples/components/context-menu.js";

const meta: Meta = { title: "Components/Context Menu", parameters: { docs: { description: { component: "The actions for an element, opened by right-click, long-press, Shift+F10 or the Menu key" } } } };
export default meta;
type Story = StoryObj;

export const OnAFile: Story = { name: "On a file", render: () => <>{examples[0].render()}</> };

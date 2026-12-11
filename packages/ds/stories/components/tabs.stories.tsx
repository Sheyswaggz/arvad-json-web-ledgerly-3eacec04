import type { Meta, StoryObj } from "@storybook/react-vite";
import examples from "../../showcase/examples/components/tabs.js";

const meta: Meta = { title: "Components/Tabs", parameters: { docs: { description: { component: "Switches between views of the same content without leaving the page" } } } };
export default meta;
type Story = StoryObj;

export const CoursePage: Story = { name: "Course page", render: () => <>{examples[0].render()}</> };
export const States: Story = { name: "States", render: () => <>{examples[1].render()}</> };

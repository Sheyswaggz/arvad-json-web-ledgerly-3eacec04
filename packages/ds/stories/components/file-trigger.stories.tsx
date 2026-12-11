import type { Meta, StoryObj } from "@storybook/react-vite";
import examples from "../../showcase/examples/components/file-trigger.js";

const meta: Meta = { title: "Components/File Trigger", parameters: { docs: { description: { component: "Opens the device's file picker or camera from the button it wraps" } } } };
export default meta;
type Story = StoryObj;

export const Files: Story = { name: "Files", render: () => <>{examples[0].render()}</> };
export const Camera: Story = { name: "Camera", render: () => <>{examples[1].render()}</> };

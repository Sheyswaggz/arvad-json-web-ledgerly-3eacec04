import type { Meta, StoryObj } from "@storybook/react-vite";
import examples from "../../showcase/examples/components/calendar.js";

const meta: Meta = { title: "Components/Calendar", parameters: { docs: { description: { component: "Shows a month and picks a date: a session date, an exam slot, a delivery day" } } } };
export default meta;
type Story = StoryObj;

export const PickADate: Story = { name: "Pick a date", render: () => <>{examples[0].render()}</> };

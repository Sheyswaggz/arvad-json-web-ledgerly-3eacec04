import type { Meta, StoryObj } from "@storybook/react-vite";
import examples from "../../showcase/examples/components/date-picker.js";

const meta: Meta = { title: "Components/Date Picker", parameters: { docs: { description: { component: "Takes a date by typing it or picking it from a calendar: a start date, a deadline" } } } };
export default meta;
type Story = StoryObj;

export const Dates: Story = { name: "Dates", render: () => <>{examples[0].render()}</> };
export const States: Story = { name: "States", render: () => <>{examples[1].render()}</> };

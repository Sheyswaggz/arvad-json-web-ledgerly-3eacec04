import type { Meta, StoryObj } from "@storybook/react-vite";
import examples from "../../showcase/examples/components/date-range-picker.js";

const meta: Meta = { title: "Components/Date Range Picker", parameters: { docs: { description: { component: "Takes a start and an end date by typing them or picking them from a calendar: a stay, a report period" } } } };
export default meta;
type Story = StoryObj;

export const ReportPeriod: Story = { name: "Report period", render: () => <>{examples[0].render()}</> };
export const EmptyRequiredWithALimit: Story = { name: "Empty, required, with a limit", render: () => <>{examples[1].render()}</> };

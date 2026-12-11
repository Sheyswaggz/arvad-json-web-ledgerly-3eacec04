import type { Meta, StoryObj } from "@storybook/react-vite";
import examples from "../../showcase/examples/components/timeline.js";

const meta: Meta = { title: "Components/Timeline", parameters: { docs: { description: { component: "Lists events in time order with a marker and a connecting line" } } } };
export default meta;
type Story = StoryObj;

export const OrderTracking: Story = { name: "Order tracking", render: () => <>{examples[0].render()}</> };
export const Tonesdots: Story = { name: "Tones (dots)", render: () => <>{examples[1].render()}</> };
export const RowsThatOpenTheirRecord: Story = { name: "Rows that open their record", render: () => <>{examples[2].render()}</> };
export const RowsThatLinkToTheirRecord: Story = { name: "Rows that link to their record", render: () => <>{examples[3].render()}</> };
export const Loading: Story = { name: "Loading", render: () => <>{examples[4].render()}</> };

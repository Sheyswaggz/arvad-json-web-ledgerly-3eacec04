import type { Meta, StoryObj } from "@storybook/react-vite";
import examples from "../../showcase/examples/components/grid-list.js";

const meta: Meta = { title: "Components/Grid List", parameters: { docs: { description: { component: "A list of rows to navigate, select and act on; rows can contain buttons" } } } };
export default meta;
type Story = StoryObj;

export const InboxAReservedMarkColumnAndPillsOnTheMetaLine: Story = { name: "Inbox: a reserved mark column and pills on the meta line", render: () => <>{examples[0].render()}</> };
export const RowsWithActions: Story = { name: "Rows with actions", render: () => <>{examples[1].render()}</> };
export const MultipleSelectionAndStates: Story = { name: "Multiple selection and states", render: () => <>{examples[2].render()}</> };
export const Loading: Story = { name: "Loading", render: () => <>{examples[3].render()}</> };

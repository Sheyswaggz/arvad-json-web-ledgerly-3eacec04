import type { Meta, StoryObj } from "@storybook/react-vite";
import examples from "../../showcase/examples/components/property-list.js";

const meta: Meta = { title: "Components/Property List", parameters: { docs: { description: { component: "A record's properties in a side panel: one line per property, label then value, edited in place" } } } };
export default meta;
type Story = StoryObj;

export const TicketDetails: Story = { name: "Ticket details", render: () => <>{examples[0].render()}</> };
export const ALongLabelInASidePanel: Story = { name: "A long label in a side panel", render: () => <>{examples[1].render()}</> };
export const StatesHoveredFocusedNothingChosenReadOnlyTags: Story = { name: "States: hovered, focused, nothing chosen, read-only tags", render: () => <>{examples[2].render()}</> };

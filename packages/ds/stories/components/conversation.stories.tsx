import type { Meta, StoryObj } from "@storybook/react-vite";
import examples from "../../showcase/examples/components/conversation.js";

const meta: Meta = { title: "Components/Conversation", parameters: { docs: { description: { component: "A thread of messages between people, oldest first, with the place to write a reply" } } } };
export default meta;
type Story = StoryObj;

export const LindenBakery: Story = { name: "Linden Bakery", render: () => <>{examples[0].render()}</> };
export const TomsRivera: Story = { name: "Tomás Rivera", render: () => <>{examples[1].render()}</> };
export const AmaraOkafor: Story = { name: "Amara Okafor", render: () => <>{examples[2].render()}</> };
export const TicketThread: Story = { name: "Ticket thread", render: () => <>{examples[3].render()}</> };
export const Sending: Story = { name: "Sending", render: () => <>{examples[4].render()}</> };
export const Loading: Story = { name: "Loading", render: () => <>{examples[5].render()}</> };

import type { Meta, StoryObj } from "@storybook/react-vite";
import examples from "../../showcase/examples/components/inline-notification.js";

const meta: Meta = { title: "Components/Inline Notification", parameters: { docs: { description: { component: "A status message placed next to the content it is about" } } } };
export default meta;
type Story = StoryObj;

export const Tones: Story = { name: "Tones", render: () => <>{examples[0].render()}</> };
export const ActionsAndDismiss: Story = { name: "Actions and dismiss", render: () => <>{examples[1].render()}</> };

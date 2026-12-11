import type { Meta, StoryObj } from "@storybook/react-vite";
import examples from "../../showcase/examples/components/text-field.js";

const meta: Meta = { title: "Components/Text Field", parameters: { docs: { description: { component: "Collects a short free-text value: a name, an email address, a coupon code" } } } };
export default meta;
type Story = StoryObj;

export const Appearance: Story = { name: "Appearance", render: () => <>{examples[0].render()}</> };
export const States: Story = { name: "States", render: () => <>{examples[1].render()}</> };
export const Necessity: Story = { name: "Necessity", render: () => <>{examples[2].render()}</> };

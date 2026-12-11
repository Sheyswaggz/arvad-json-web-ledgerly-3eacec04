import type { Meta, StoryObj } from "@storybook/react-vite";
import examples from "../../showcase/examples/compositions/site-header.js";

const meta: Meta = { title: "Compositions/Site Header", parameters: { docs: { description: { component: "The site header: logo, primary navigation, search, utilities and account, with engine-owned compact and scroll behaviour" } } } };
export default meta;
type Story = StoryObj;

export const AmaraOkafor: Story = { name: "Amara Okafor", render: () => <>{examples[0].render()}</> };
export const Configured: Story = { name: "Configured", render: () => <>{examples[1].render()}</> };
export const SignedIn: Story = { name: "Signed in", render: () => <>{examples[2].render()}</> };
export const PageActions: Story = { name: "Page actions", render: () => <>{examples[3].render()}</> };
export const Variants: Story = { name: "Variants", render: () => <>{examples[4].render()}</> };
export const Surfaces: Story = { name: "Surfaces", render: () => <>{examples[5].render()}</> };
export const Scrolled: Story = { name: "Scrolled", render: () => <>{examples[6].render()}</> };
export const RowsUnderTheBar: Story = { name: "Rows under the bar", render: () => <>{examples[7].render()}</> };

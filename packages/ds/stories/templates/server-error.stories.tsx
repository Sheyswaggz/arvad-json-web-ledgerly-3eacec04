import type { Meta, StoryObj } from "@storybook/react-vite";
import examples from "../../showcase/examples/templates/server-error.js";

const meta: Meta = { title: "Templates/Server Error", parameters: { docs: { description: { component: "A full 500 page inside the site header and footer, with an error reference and one recovery action" } } } };
export default meta;
type Story = StoryObj;

export const AmaraOkafor: Story = { name: "Amara Okafor", render: () => <>{examples[0].render()}</> };
export const ServerError: Story = { name: "Server error", render: () => <>{examples[1].render()}</> };

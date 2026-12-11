import type { Meta, StoryObj } from "@storybook/react-vite";
import examples from "../../showcase/examples/templates/not-found.js";

const meta: Meta = { title: "Templates/Not Found", parameters: { docs: { description: { component: "A full 404 page inside the site header and footer, with search or a way home" } } } };
export default meta;
type Story = StoryObj;

export const NotFoundWithSearch: Story = { name: "Not found with search", render: () => <>{examples[0].render()}</> };

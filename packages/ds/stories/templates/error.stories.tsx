import type { Meta, StoryObj } from "@storybook/react-vite";
import examples from "../../showcase/examples/templates/error.js";

const meta: Meta = { title: "Templates/Error", parameters: { docs: { description: { component: "A page whose content failed to load, with one recovery action" } } } };
export default meta;
type Story = StoryObj;

export const AmaraOkafor: Story = { name: "Amara Okafor", render: () => <>{examples[0].render()}</> };
export const GradesFailedToLoad: Story = { name: "Grades failed to load", render: () => <>{examples[1].render()}</> };

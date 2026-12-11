import type { Meta, StoryObj } from "@storybook/react-vite";
import examples from "../../showcase/examples/templates/empty.js";

const meta: Meta = { title: "Templates/Empty", parameters: { docs: { description: { component: "A page with nothing in it yet: its title, why it is empty and the one action that fills it" } } } };
export default meta;
type Story = StoryObj;

export const AmaraOkafor: Story = { name: "Amara Okafor", render: () => <>{examples[0].render()}</> };
export const SavedCoursesEmpty: Story = { name: "Saved courses, empty", render: () => <>{examples[1].render()}</> };

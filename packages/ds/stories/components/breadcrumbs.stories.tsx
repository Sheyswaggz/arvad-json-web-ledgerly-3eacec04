import type { Meta, StoryObj } from "@storybook/react-vite";
import examples from "../../showcase/examples/components/breadcrumbs.js";

const meta: Meta = { title: "Components/Breadcrumbs", parameters: { docs: { description: { component: "Shows where the current page sits in the site hierarchy, with links to each level" } } } };
export default meta;
type Story = StoryObj;

export const CoursePath: Story = { name: "Course path", render: () => <>{examples[0].render()}</> };
export const TwoLevels: Story = { name: "Two levels", render: () => <>{examples[1].render()}</> };

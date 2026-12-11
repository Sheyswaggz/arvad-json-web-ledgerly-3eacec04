import type { Meta, StoryObj } from "@storybook/react-vite";
import examples from "../../showcase/examples/components/carousel.js";

const meta: Meta = { title: "Components/Carousel", parameters: { docs: { description: { component: "A set of slides shown one at a time, moved with Previous and Next" } } } };
export default meta;
type Story = StoryObj;

export const ProjectStages: Story = { name: "Project stages", render: () => <>{examples[0].render()}</> };

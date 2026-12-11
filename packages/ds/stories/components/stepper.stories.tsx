import type { Meta, StoryObj } from "@storybook/react-vite";
import examples from "../../showcase/examples/components/stepper.js";

const meta: Meta = { title: "Components/Stepper", parameters: { docs: { description: { component: "Shows the steps of a flow and which are done, current and still to come" } } } };
export default meta;
type Story = StoryObj;

export const HorizontalStartMiddleFinished: Story = { name: "Horizontal: start, middle, finished", render: () => <>{examples[0].render()}</> };
export const OrientationsWithDescriptions: Story = { name: "Orientations with descriptions", render: () => <>{examples[1].render()}</> };

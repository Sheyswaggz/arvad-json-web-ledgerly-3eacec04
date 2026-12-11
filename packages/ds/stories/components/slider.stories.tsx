import type { Meta, StoryObj } from "@storybook/react-vite";
import examples from "../../showcase/examples/components/slider.js";

const meta: Meta = { title: "Components/Slider", parameters: { docs: { description: { component: "Picks a value or a range from a continuous scale: price range, playback speed, daily goal" } } } };
export default meta;
type Story = StoryObj;

export const ValueAndRange: Story = { name: "Value and range", render: () => <>{examples[0].render()}</> };
export const States: Story = { name: "States", render: () => <>{examples[1].render()}</> };

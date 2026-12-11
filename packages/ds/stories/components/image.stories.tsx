import type { Meta, StoryObj } from "@storybook/react-vite";
import examples from "../../showcase/examples/components/image.js";

const meta: Meta = { title: "Components/Image", parameters: { docs: { description: { component: "A picture at a fixed aspect ratio with the system's image corner" } } } };
export default meta;
type Story = StoryObj;

export const Ratios: Story = { name: "Ratios", render: () => <>{examples[0].render()}</> };
export const CornersAndFit: Story = { name: "Corners and fit", render: () => <>{examples[1].render()}</> };
export const LoadingTheFrameHoldsEachRatioUntilThePictureArrives: Story = { name: "Loading: the frame holds each ratio until the picture arrives", render: () => <>{examples[2].render()}</> };

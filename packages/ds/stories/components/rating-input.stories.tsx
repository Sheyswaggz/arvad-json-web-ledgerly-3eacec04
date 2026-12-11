import type { Meta, StoryObj } from "@storybook/react-vite";
import examples from "../../showcase/examples/components/rating-input.js";

const meta: Meta = { title: "Components/Rating Input", parameters: { docs: { description: { component: "A score from one to five chosen with stars, each star named in words" } } } };
export default meta;
type Story = StoryObj;

export const Score: Story = { name: "Score", render: () => <>{examples[0].render()}</> };
export const UnratedAndDisabled: Story = { name: "Unrated and disabled", render: () => <>{examples[1].render()}</> };

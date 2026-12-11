import type { Meta, StoryObj } from "@storybook/react-vite";
import examples from "../../showcase/examples/templates/dashboard.js";

const meta: Meta = { title: "Templates/Dashboard", parameters: { docs: { description: { component: "A signed-in home: page header with actions, key figures, a card grid and recent activity" } } } };
export default meta;
type Story = StoryObj;

export const AmaraOkafor: Story = { name: "Amara Okafor", render: () => <>{examples[0].render()}</> };
export const SignedInHome: Story = { name: "Signed-in home", render: () => <>{examples[1].render()}</> };
export const Loading: Story = { name: "Loading", render: () => <>{examples[2].render()}</> };

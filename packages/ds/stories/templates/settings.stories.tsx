import type { Meta, StoryObj } from "@storybook/react-vite";
import examples from "../../showcase/examples/templates/settings.js";

const meta: Meta = { title: "Templates/Settings", parameters: { docs: { description: { component: "Sections of settings with side navigation, plus the engine's appearance, motion, sound, language and delete-account rows" } } } };
export default meta;
type Story = StoryObj;

export const AmaraOkafor: Story = { name: "Amara Okafor", render: () => <>{examples[0].render()}</> };
export const AccountSettings: Story = { name: "Account settings", render: () => <>{examples[1].render()}</> };
export const Loading: Story = { name: "Loading", render: () => <>{examples[2].render()}</> };

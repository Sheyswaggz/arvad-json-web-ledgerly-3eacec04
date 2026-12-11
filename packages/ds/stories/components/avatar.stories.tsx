import type { Meta, StoryObj } from "@storybook/react-vite";
import examples from "../../showcase/examples/components/avatar.js";

const meta: Meta = { title: "Components/Avatar", parameters: { docs: { description: { component: "A person's or organisation's picture, or their initials when there is none" } } } };
export default meta;
type Story = StoryObj;

export const AmaraOkafor: Story = { name: "Amara Okafor", render: () => <>{examples[0].render()}</> };
export const LucaFernndez: Story = { name: "Lucía Fernández", render: () => <>{examples[1].render()}</> };
export const KenjiWatanabe: Story = { name: "Kenji Watanabe", render: () => <>{examples[2].render()}</> };
export const PriyaRaman: Story = { name: "Priya Raman", render: () => <>{examples[3].render()}</> };
export const NoahSchmidt: Story = { name: "Noah Schmidt", render: () => <>{examples[4].render()}</> };
export const FatimaZahra: Story = { name: "Fatima Zahra", render: () => <>{examples[5].render()}</> };
export const IbrahimMusa: Story = { name: "Ibrahim Musa", render: () => <>{examples[6].render()}</> };
export const SizesPictureAndInitials: Story = { name: "Sizes: picture and initials", render: () => <>{examples[7].render()}</> };
export const CategoricalTones: Story = { name: "Categorical tones", render: () => <>{examples[8].render()}</> };
export const LoadingAPlaceholderAtEverySize: Story = { name: "Loading: a placeholder at every size", render: () => <>{examples[9].render()}</> };

import type { Meta, StoryObj } from "@storybook/react-vite";
import examples from "../../showcase/examples/components/avatar-group.js";

const meta: Meta = { title: "Components/Avatar Group", parameters: { docs: { description: { component: "A row of overlapping avatars with a count of the rest" } } } };
export default meta;
type Story = StoryObj;

export const AmaraOkafor: Story = { name: "Amara Okafor", render: () => <>{examples[0].render()}</> };
export const KenjiWatanabe: Story = { name: "Kenji Watanabe", render: () => <>{examples[1].render()}</> };
export const LucaFernndez: Story = { name: "Lucía Fernández", render: () => <>{examples[2].render()}</> };
export const PriyaRaman: Story = { name: "Priya Raman", render: () => <>{examples[3].render()}</> };
export const NoahSchmidt: Story = { name: "Noah Schmidt", render: () => <>{examples[4].render()}</> };
export const FatimaZahra: Story = { name: "Fatima Zahra", render: () => <>{examples[5].render()}</> };
export const IbrahimMusa: Story = { name: "Ibrahim Musa", render: () => <>{examples[6].render()}</> };
export const ChloeMartin: Story = { name: "Chloe Martin", render: () => <>{examples[7].render()}</> };
export const MateoRossi: Story = { name: "Mateo Rossi", render: () => <>{examples[8].render()}</> };
export const SizesWithOverflow: Story = { name: "Sizes with overflow", render: () => <>{examples[9].render()}</> };

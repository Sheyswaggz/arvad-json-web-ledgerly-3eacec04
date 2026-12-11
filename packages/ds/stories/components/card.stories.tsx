import type { Meta, StoryObj } from "@storybook/react-vite";
import examples from "../../showcase/examples/components/card.js";

const meta: Meta = { title: "Components/Card", parameters: { docs: { description: { component: "A summary of one item (a course, a product, an article) that can link to its page" } } } };
export default meta;
type Story = StoryObj;

export const MediaCardslinked: Story = { name: "Media cards (linked)", render: () => <>{examples[0].render()}</> };
export const SelectedOnePressableCardChosen: Story = { name: "Selected: one pressable card chosen", render: () => <>{examples[1].render()}</> };
export const States: Story = { name: "States", render: () => <>{examples[2].render()}</> };
export const StaticSplitAndAppearance: Story = { name: "Static, split and appearance", render: () => <>{examples[3].render()}</> };
export const LoadingTitleKeptBodyLinesUntilTheContentArrives: Story = { name: "Loading: title kept, body lines until the content arrives", render: () => <>{examples[4].render()}</> };

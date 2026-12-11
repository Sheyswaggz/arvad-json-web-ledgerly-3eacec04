import type { Meta, StoryObj } from "@storybook/react-vite";
import examples from "../../showcase/examples/components/skeleton.js";

const meta: Meta = { title: "Components/Skeleton", parameters: { docs: { description: { component: "A placeholder in the shape of content that is still loading" } } } };
export default meta;
type Story = StoryObj;

export const Shapes: Story = { name: "Shapes", render: () => <>{examples[0].render()}</> };
export const LinesInATypeRoleBesideTheTextTheyStandFor: Story = { name: "Lines in a type role, beside the text they stand for", render: () => <>{examples[1].render()}</> };
export const LineWidths: Story = { name: "Line widths", render: () => <>{examples[2].render()}</> };
export const ALoadingCourseCard: Story = { name: "A loading course card", render: () => <>{examples[3].render()}</> };

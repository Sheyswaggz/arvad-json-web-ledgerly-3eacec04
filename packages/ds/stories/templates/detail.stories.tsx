import type { Meta, StoryObj } from "@storybook/react-vite";
import examples from "../../showcase/examples/templates/detail.js";

const meta: Meta = { title: "Templates/Detail", parameters: { docs: { description: { component: "One item in depth: breadcrumbs, media, body sections, a side panel and a sticky action bar on phones" } } } };
export default meta;
type Story = StoryObj;

export const AmaraOkafor: Story = { name: "Amara Okafor", render: () => <>{examples[0].render()}</> };
export const CoursePage: Story = { name: "Course page", render: () => <>{examples[1].render()}</> };
export const TabbedSectionsWithActionBar: Story = { name: "Tabbed sections with action bar", render: () => <>{examples[2].render()}</> };
export const ShortTitle: Story = { name: "Short title", render: () => <>{examples[3].render()}</> };
export const Loading: Story = { name: "Loading", render: () => <>{examples[4].render()}</> };
export const LoadingALongTitle: Story = { name: "Loading a long title", render: () => <>{examples[5].render()}</> };
export const LoadingAShortTitle: Story = { name: "Loading a short title", render: () => <>{examples[6].render()}</> };
export const ColdLoadThenTheRecord: Story = { name: "Cold load, then the record", render: () => <>{examples[7].render()}</> };

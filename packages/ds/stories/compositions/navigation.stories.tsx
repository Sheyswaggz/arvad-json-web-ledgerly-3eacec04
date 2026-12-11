import type { Meta, StoryObj } from "@storybook/react-vite";
import examples from "../../showcase/examples/compositions/navigation.js";

const meta: Meta = { title: "Compositions/Navigation", parameters: { docs: { description: { component: "The system's destinations as a bottom bar, rail, sidebar or drawer, marking the current page" } } } };
export default meta;
type Story = StoryObj;

export const BottomNavigation: Story = { name: "Bottom navigation", render: () => <>{examples[0].render()}</> };
export const CentreActionAndSelectedLabels: Story = { name: "Centre action and selected labels", render: () => <>{examples[1].render()}</> };
export const Rail: Story = { name: "Rail", render: () => <>{examples[2].render()}</> };
export const Sidebar: Story = { name: "Sidebar", render: () => <>{examples[3].render()}</> };
export const GroupedSectionsWithCounts: Story = { name: "Grouped sections with counts", render: () => <>{examples[4].render()}</> };
export const BottomNavigationWithCounts: Story = { name: "Bottom navigation with counts", render: () => <>{examples[5].render()}</> };
export const WorkspaceSwitcher: Story = { name: "Workspace switcher", render: () => <>{examples[6].render()}</> };
export const DrawerAndSheet: Story = { name: "Drawer and sheet", render: () => <>{examples[7].render()}</> };

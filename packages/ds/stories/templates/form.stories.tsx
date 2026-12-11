import type { Meta, StoryObj } from "@storybook/react-vite";
import examples from "../../showcase/examples/templates/form.js";

const meta: Meta = { title: "Templates/Form" };
export default meta;
type Story = StoryObj;

export const Name: Story = { name: "name", render: () => <>{examples[0].render()}</> };
export const Email: Story = { name: "email", render: () => <>{examples[1].render()}</> };
export const Country: Story = { name: "country", render: () => <>{examples[2].render()}</> };
export const Income: Story = { name: "income", render: () => <>{examples[3].render()}</> };
export const Reason: Story = { name: "reason", render: () => <>{examples[4].render()}</> };
export const Updates: Story = { name: "updates", render: () => <>{examples[5].render()}</> };
export const Honest: Story = { name: "honest", render: () => <>{examples[6].render()}</> };
export const AmaraOkafor: Story = { name: "Amara Okafor", render: () => <>{examples[7].render()}</> };
export const GroupedFields: Story = { name: "Grouped fields", render: () => <>{examples[8].render()}</> };
export const ServerErrorsInTheSummary: Story = { name: "Server errors in the summary", render: () => <>{examples[9].render()}</> };
export const Loading: Story = { name: "Loading", render: () => <>{examples[10].render()}</> };

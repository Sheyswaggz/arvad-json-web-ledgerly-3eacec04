import type { Meta, StoryObj } from "@storybook/react-vite";
import examples from "../../showcase/examples/components/board.js";

const meta: Meta = { title: "Components/Board", parameters: { docs: { description: { component: "Work items in lanes (stages, people, days) that people move from lane to lane" } } } };
export default meta;
type Story = StoryObj;

export const Due: Story = { name: "Due", render: () => <>{examples[0].render()}</> };
export const NoorHaddad: Story = { name: "Noor Haddad", render: () => <>{examples[1].render()}</> };
export const Due2: Story = { name: "Due", render: () => <>{examples[2].render()}</> };
export const KofiMensah: Story = { name: "Kofi Mensah", render: () => <>{examples[3].render()}</> };
export const Due22: Story = { name: "Due", render: () => <>{examples[4].render()}</> };
export const AdaOkafor: Story = { name: "Ada Okafor", render: () => <>{examples[5].render()}</> };
export const Booked: Story = { name: "Booked", render: () => <>{examples[6].render()}</> };
export const BeaLindqvist: Story = { name: "Bea Lindqvist", render: () => <>{examples[7].render()}</> };
export const Due222: Story = { name: "Due", render: () => <>{examples[8].render()}</> };
export const NoorHaddad2: Story = { name: "Noor Haddad", render: () => <>{examples[9].render()}</> };
export const Due2222: Story = { name: "Due", render: () => <>{examples[10].render()}</> };
export const BeaLindqvist2: Story = { name: "Bea Lindqvist", render: () => <>{examples[11].render()}</> };
export const Stages: Story = { name: "Stages", render: () => <>{examples[12].render()}</> };
export const SevenLanesScrollSideways: Story = { name: "Seven lanes scroll sideways", render: () => <>{examples[13].render()}</> };
export const ReadOnly: Story = { name: "Read-only", render: () => <>{examples[14].render()}</> };
export const Loading: Story = { name: "Loading", render: () => <>{examples[15].render()}</> };

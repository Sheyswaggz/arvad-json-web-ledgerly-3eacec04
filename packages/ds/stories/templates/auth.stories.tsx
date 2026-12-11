import type { Meta, StoryObj } from "@storybook/react-vite";
import examples from "../../showcase/examples/templates/auth.js";

const meta: Meta = { title: "Templates/Auth", parameters: { docs: { description: { component: "Sign in, sign up, magic link, one-time code and password reset in one centred card" } } } };
export default meta;
type Story = StoryObj;

export const SignInWithSocialProviders: Story = { name: "Sign in with social providers", render: () => <>{examples[0].render()}</> };
export const SignUpWithTerms: Story = { name: "Sign up with terms", render: () => <>{examples[1].render()}</> };
export const OneTimeCodeAfterAFailedAttempt: Story = { name: "One-time code after a failed attempt", render: () => <>{examples[2].render()}</> };
export const ForgotPassword: Story = { name: "Forgot password", render: () => <>{examples[3].render()}</> };
export const SignInOnAPageOfItsOwn: Story = { name: "Sign in on a page of its own", render: () => <>{examples[4].render()}</> };
export const AnInvitationInPlaceOfTheForm: Story = { name: "An invitation in place of the form", render: () => <>{examples[5].render()}</> };

import {
  InlineNotification,
  inlineNotificationOptions,
} from "../../../src/index.js";
import type { Example } from "../../types.js";

const COPY = {
  info: {
    title: "Your certificate is on its way",
    body: "We email it within 24 hours of your final grade.",
  },
  success: {
    title: "Assignment submitted",
    body: "Peer reviews open on Friday, 14 March.",
  },
  warning: {
    title: "Your trial ends in 3 days",
    body: "Add a payment method to keep access to all 12 courses.",
  },
  danger: {
    title: "Payment failed",
    body: "Your card was declined. Update it to keep your subscription.",
  },
} as const;

const noop = () => {};

export default [
  {
    name: "Tones",
    render: () => (
      <div className="showcase-stack">
        {inlineNotificationOptions.tone.map((tone) => (
          <InlineNotification key={tone} tone={tone} title={COPY[tone].title}>
            {COPY[tone].body}
          </InlineNotification>
        ))}
      </div>
    ),
  },
  {
    name: "Actions and dismiss",
    render: () => (
      <div className="showcase-stack">
        <InlineNotification
          tone="danger"
          title="Payment failed"
          live="assertive"
          actions={[
            { label: "Update card", onPress: noop },
            { label: "Contact support", onPress: noop },
          ]}
          onDismiss={noop}
        >
          Your card ending 4242 was declined on 2 March.
        </InlineNotification>
        <InlineNotification tone="info" onDismiss={noop} hideIcon>
          New: download lectures to watch offline.
        </InlineNotification>
      </div>
    ),
  },
] satisfies Example[];

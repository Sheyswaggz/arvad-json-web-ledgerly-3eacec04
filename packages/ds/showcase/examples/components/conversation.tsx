import { SendIcon } from "../../../src/icons/index.js";
import { Button, Conversation, ConversationDivider, FileCard, Message, Stack, TextArea } from "../../../src/index.js";
import type { Example } from "../../types.js";

const customer = { name: "Linden Bakery" };
const agent = { name: "Tomás Rivera" };
const colleague = { name: "Amara Okafor" };

export default [
  {
    name: "Ticket thread",
    render: () => (
      <Conversation
        label="Ticket 1043: Leak under the prep sink"
        composer={
          <Stack gap="sm">
            <TextArea label="Reply" rows={3} />
            <Button leadingIcon={<SendIcon />}>Send reply</Button>
          </Stack>
        }
      >
        <ConversationDivider label="Monday, 3 March" />
        <Message author={customer} time={{ dateTime: "2026-03-03T08:12:00Z", label: "08:12" }}>
          Water is pooling under the prep sink again. It started after the weekend clean.
        </Message>
        <Message
          author={agent}
          time={{ dateTime: "2026-03-03T08:40:00Z", label: "08:40" }}
          attachments={<FileCard name="Booking confirmation.pdf" type="application/pdf" size={92_000} href="#booking" />}
        >
          Thanks for the photos. An engineer can come tomorrow between 9 and 11; the booking is attached.
        </Message>
        <Message author={colleague} kind="note" time={{ dateTime: "2026-03-03T08:44:00Z", label: "08:44" }}>
          Same trap was replaced in January. Bring the longer washer kit.
        </Message>
        <ConversationDivider kind="unread" />
        <Message author={customer} time={{ dateTime: "2026-03-03T09:05:00Z", label: "09:05" }}>
          Tomorrow at 9 works. The side door will be open.
        </Message>
        <Message
          author={agent}
          status="failed"
          time={{ dateTime: "2026-03-03T09:07:00Z", label: "09:07" }}
          retry={<Button size="sm">Retry</Button>}
        >
          Great, see you then.
        </Message>
      </Conversation>
    ),
  },
  {
    name: "Sending",
    render: () => (
      <Conversation label="Team channel: Schedule">
        <Message author={colleague} status="sending" time={{ dateTime: "2026-03-04T07:58:00Z", label: "07:58" }}>
          I can take the 2 pm job at Harbour Street.
        </Message>
      </Conversation>
    ),
  },
  {
    name: "Loading",
    render: () => (
      <Conversation
        label="Ticket 1043: Leak under the prep sink"
        state="loading"
        loadingLabel="Loading the ticket's messages"
        composer={
          <Stack gap="sm">
            <TextArea label="Reply" rows={3} />
            <Button leadingIcon={<SendIcon />}>Send reply</Button>
          </Stack>
        }
      />
    ),
  },
] satisfies Example[];

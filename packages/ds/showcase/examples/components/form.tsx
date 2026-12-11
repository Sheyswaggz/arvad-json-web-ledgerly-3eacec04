import { Button, ButtonGroup, Checkbox, Form, TextField } from "../../../src/index.js";
import type { Example } from "../../types.js";

export default [
  {
    name: "Submit",
    render: () => (
      <div className="showcase-stack">
        <Form>
          <TextField name="name" label="Full name" autoComplete="name" isRequired />
          <TextField name="email" type="email" label="Email address" autoComplete="email" isRequired description="We'll send your receipt here" />
          <Checkbox name="terms" value="yes" isRequired>
            I agree to the terms of enrolment
          </Checkbox>
          <ButtonGroup align="end">
            <Button type="submit">Enrol now</Button>
          </ButtonGroup>
        </Form>
      </div>
    ),
  },
  {
    name: "Error summary",
    render: () => (
      <div className="showcase-stack">
        <Form validationErrors={{ coupon: "This code expired on 31 March.", card: "Enter all 16 digits of the card number." }}>
          <TextField name="card" label="Card number" defaultValue="4242 4242 4242" autoComplete="cc-number" />
          <TextField name="coupon" label="Coupon code" defaultValue="SPRING-25" />
          <ButtonGroup align="end">
            <Button type="submit">Pay $49</Button>
          </ButtonGroup>
        </Form>
      </div>
    ),
  },
] satisfies Example[];

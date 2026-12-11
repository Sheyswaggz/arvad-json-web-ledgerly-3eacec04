"use client";
import { useId, useState } from "react";
import { Form } from "react-aria-components";
import { Button } from "../../components/button/Button.js";
import { TextField } from "../../components/text-field/TextField.js";
import { emphasisOf, type ItemOf } from "../navigation/shared.js";
import { siteFooterCopy as copy, siteFooterSlots as slots } from "./variants.js";

/** An email sign-up: a labelled field, a button, the consent text and a polite confirmation. */
export function Newsletter({ item, onSubscribe }: { item: ItemOf<"newsletter">; onSubscribe?: (email: string) => void }) {
  const [done, setDone] = useState(false);
  const titleId = useId();
  return (
    <section className={slots.newsletter} aria-labelledby={titleId}>
      <h2 id={titleId} className={slots.newsletterTitle}>
        {item.heading}
      </h2>
      <Form
        className={slots.newsletterForm}
        onSubmit={(e) => {
          e.preventDefault();
          const email = String(new FormData(e.currentTarget).get("email") ?? "");
          onSubscribe?.(email);
          setDone(true);
        }}
      >
        <TextField name="email" type="email" label={copy.email} isRequired autoComplete="email" size="md" />
        <Button type="submit" emphasis={emphasisOf("filled")}>
          {copy.subscribe}
        </Button>
      </Form>
      <p className={slots.consent}>{item.consent}</p>
      <p className={slots.status} role="status">
        {done ? copy.subscribed : ""}
      </p>
    </section>
  );
}

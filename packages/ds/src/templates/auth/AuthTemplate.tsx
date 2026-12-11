"use client";
import { type FormEvent, type ReactNode } from "react";
import { Button } from "../../components/button/Button.js";
import {
  buttonOptions,
  type ButtonEmphasis,
} from "../../components/button/variants.js";
import { Card } from "../../components/card/Card.js";
import { CodeField } from "../../components/code-field/CodeField.js";
import { Container } from "../../components/container/Container.js";
import { Form } from "../../components/form/Form.js";
import { Heading } from "../../components/heading/Heading.js";
import { InlineNotification } from "../../components/inline-notification/InlineNotification.js";
import { Link } from "../../components/link/Link.js";
import { PasswordField } from "../../components/password-field/PasswordField.js";
import { Text } from "../../components/text/Text.js";
import { TextField } from "../../components/text-field/TextField.js";
import { config } from "../../compositions/config.js";
import { Logo } from "../../compositions/navigation/shared.js";
import { ArrowLeftIcon } from "../../icons/index.js";
import { cx } from "../../lib/cx.js";
import { authAttributes, authCopy, authSlots } from "./variants.js";

const SECONDARY = ((["outlined", "tonal"] as const).find((e) =>
  (buttonOptions.emphasis as readonly string[]).includes(e),
) ?? "text") as ButtonEmphasis;

export type AuthTemplateMode =
  "sign-in" | "sign-up" | "magic-link" | "one-time-code" | "forgot-password";

export interface AuthTemplateProvider {
  id: string;
  /** The provider's name: "Google", "Apple". */
  label: string;
  /** The provider's mark (decorative). */
  icon?: ReactNode;
}

export interface AuthTemplateValues {
  email?: string;
  password?: string;
  name?: string;
  code?: string;
}

export interface AuthTemplateProps {
  mode: AuthTemplateMode;
  /** Overrides the mode's title. */
  title?: string;
  /** A line under the title. */
  description?: ReactNode;
  /** The logo or mark above the title; the system's logo (mark and name) when omitted. */
  brand?: ReactNode;
  /** The steps the product offers; a link to a step not listed is not shown. Default: every step. */
  modes?: readonly AuthTemplateMode[];
  /** Social sign-in, shown in sign-in and sign-up. */
  providers?: AuthTemplateProvider[];
  onProvider?: (id: string) => void;
  onSubmit?: (mode: AuthTemplateMode, values: AuthTemplateValues) => void;
  /** Links between modes: a URL per mode, or a handler (client routing). */
  modeHref?: Partial<Record<AuthTemplateMode, string>>;
  onModeChange?: (mode: AuthTemplateMode) => void;
  /** Where the one-time code was sent, shown in its description. */
  codeDestination?: string;
  codeLength?: number;
  onResendCode?: () => void;
  /** A failure from the server, shown above the form: "That password doesn't match. Try again or reset it." */
  serverError?: { title: string; body?: ReactNode };
  /** Shown under the sign-up button: terms and privacy links. */
  legal?: ReactNode;
  pending?: boolean;
  defaultEmail?: string;
  labels?: Partial<Record<keyof typeof authCopy, string>>;
  /** `page` for a page of its own (the card centred in the viewport, in its own `main`); `embedded` inside an app shell. */
  frame?: "embedded" | "page";
  /** In place of the form, providers and mode links: another way in (a demo's people, an invitation). */
  children?: ReactNode;
  className?: string;
}

/** One authentication step in a centred card; the mode picks the fields and the links. */
export function AuthTemplate({
  mode,
  title,
  description,
  brand,
  providers = [],
  onProvider,
  onSubmit,
  modeHref,
  onModeChange,
  modes,
  codeDestination,
  codeLength = 6,
  onResendCode,
  serverError,
  legal,
  pending,
  defaultEmail,
  labels,
  frame,
  children,
  className,
}: AuthTemplateProps) {
  const copy = { ...authCopy, ...labels };
  const { className: root, ...data } = authAttributes({ frame });
  const terms = config.copy;
  const head = {
    "sign-in": { title: terms.signIn, body: undefined, action: terms.signIn },
    "sign-up": { title: terms.signUp, body: undefined, action: terms.signUp },
    "magic-link": {
      title: copy.magicTitle,
      body: copy.magicBody,
      action: copy.magicAction,
    },
    "one-time-code": {
      title: copy.codeTitle,
      body: codeDestination
        ? copy.codeBody.replace("{email}", codeDestination)
        : undefined,
      action: copy.codeAction,
    },
    "forgot-password": {
      title: copy.forgotTitle,
      body: copy.forgotBody,
      action: copy.forgotAction,
    },
  }[mode];
  const social =
    (mode === "sign-in" || mode === "sign-up") && providers.length > 0;
  const offers = (to: AuthTemplateMode) => !modes || modes.includes(to);
  const go = (to: AuthTemplateMode, label: ReactNode) => (
    <Link
      href={modeHref?.[to]}
      onPress={onModeChange ? () => onModeChange(to) : undefined}
    >
      {label}
    </Link>
  );
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const values: AuthTemplateValues = {};
    for (const key of ["email", "password", "name", "code"] as const) {
      const v = form.get(key);
      if (typeof v === "string") values[key] = v;
    }
    onSubmit?.(mode, values);
  };

  return (
    <Container as={frame === "page" ? "main" : "div"} width="content" spacing={frame === "page" ? "none" : "section"} className={className}>
      <div {...data} className={cx(root)}>
        <Card className={authSlots.panel}>
          <div className={authSlots.body}>
            <div className={authSlots.intro}>
              {brand ?? <Logo form="lockup" classes={authSlots} />}
              <Heading
                level={1}
                role="headline.md"
                className={authSlots.heading}
              >
                {title ?? head.title}
              </Heading>
              {(description ?? head.body) && (
                <Text as="p" tone="secondary" align="center">
                  {description ?? head.body}
                </Text>
              )}
            </div>

            {serverError && (
              <InlineNotification
                tone="danger"
                title={serverError.title}
                live="assertive"
              >
                {serverError.body}
              </InlineNotification>
            )}

            {children ?? (
              <>
                {social && (
                  <>
                    <div className={authSlots.providers}>
                      {providers.map((p) => (
                        <Button
                          key={p.id}
                          emphasis={SECONDARY}
                          leadingIcon={p.icon}
                          onPress={() => onProvider?.(p.id)}
                        >
                          {copy.continueWith.replace("{provider}", p.label)}
                        </Button>
                      ))}
                    </div>
                    <div className={authSlots.separator}>
                      <span className={authSlots.rule} aria-hidden="true" />
                      <Text role="label.md" tone="secondary">
                        {copy.or}
                      </Text>
                      <span className={authSlots.rule} aria-hidden="true" />
                    </div>
                  </>
                )}

                <Form onSubmit={submit}>
                  {mode === "sign-up" && (
                    <TextField
                      name="name"
                      label={copy.name}
                      autoComplete="name"
                      isRequired
                    />
                  )}
                  {mode !== "one-time-code" && (
                    <TextField
                      name="email"
                      type="email"
                      label={copy.email}
                      autoComplete={mode === "sign-up" ? "email" : "username"}
                      defaultValue={defaultEmail}
                      isRequired
                    />
                  )}
                  {(mode === "sign-in" || mode === "sign-up") && (
                    <PasswordField
                      name="password"
                      label={copy.password}
                      autoComplete={
                        mode === "sign-up" ? "new-password" : "current-password"
                      }
                      description={
                        mode === "sign-up" ? copy.passwordHelp : undefined
                      }
                      minLength={mode === "sign-up" ? 8 : undefined}
                      isRequired
                    />
                  )}
                  {mode === "one-time-code" && (
                    <CodeField
                      name="code"
                      label={copy.code}
                      length={codeLength}
                      autoComplete="one-time-code"
                      isRequired
                    />
                  )}
                  {mode === "sign-in" && offers("forgot-password") && (
                    <Text as="p">{go("forgot-password", copy.forgot)}</Text>
                  )}
                  <Button type="submit" isPending={pending}>
                    {head.action}
                  </Button>
                  {mode === "sign-up" && legal && (
                    <Text as="p" role="body.sm" tone="secondary">
                      {legal}
                    </Text>
                  )}

                  {mode === "one-time-code" && onResendCode && (
                    <Button emphasis="text" onPress={onResendCode}>
                      {copy.resend}
                    </Button>
                  )}
                </Form>

                <div className={authSlots.switch}>
                  {mode === "sign-in" && offers("sign-up") && (
                    <>
                      <Text tone="secondary">{copy.noAccount}</Text>
                      {go("sign-up", terms.signUp)}
                    </>
                  )}
                  {mode === "sign-up" && (
                    <>
                      <Text tone="secondary">{copy.haveAccount}</Text>
                      {go("sign-in", terms.signIn)}
                    </>
                  )}
                  {mode !== "sign-in" && mode !== "sign-up" && (
                    <Text as="p">
                      {go(
                        "sign-in",
                        <>
                          <ArrowLeftIcon /> {terms.signIn}
                        </>,
                      )}
                    </Text>
                  )}
                </div>
                {mode === "sign-in" && offers("magic-link") && (
                  <Text as="p" align="center">
                    {go("magic-link", copy.useLink)}
                  </Text>
                )}
              </>
            )}
          </div>
        </Card>
      </div>
    </Container>
  );
}

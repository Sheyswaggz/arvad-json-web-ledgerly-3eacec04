"use client";
import { useId, useState, type FormEvent, type ReactNode } from "react";
import { Button } from "../../components/button/Button.js";
import {
  buttonOptions,
  type ButtonEmphasis,
} from "../../components/button/variants.js";
import { ButtonGroup } from "../../components/button-group/ButtonGroup.js";
import { Card } from "../../components/card/Card.js";
import { Checkbox } from "../../components/checkbox/Checkbox.js";
import { Container } from "../../components/container/Container.js";
import { Form } from "../../components/form/Form.js";
import { Heading } from "../../components/heading/Heading.js";
import { Radio, RadioGroup } from "../../components/radio-group/RadioGroup.js";
import { Select, SelectItem } from "../../components/select/Select.js";
import { Skeleton } from "../../components/skeleton/Skeleton.js";
import { FieldNecessity } from "../../components/field/FieldParts.js";
import { useFieldFrame } from "../../components/field/frame.js";
import { fieldSlots } from "../../components/field/variants.js";
import { Grid } from "../../components/grid/Grid.js";
import { Stack } from "../../components/stack/Stack.js";
import { Switch } from "../../components/switch/Switch.js";
import { Text } from "../../components/text/Text.js";
import { TextArea } from "../../components/text-area/TextArea.js";
import { TextField } from "../../components/text-field/TextField.js";

const SECONDARY = ((["outlined", "tonal"] as const).find((e) =>
  (buttonOptions.emphasis as readonly string[]).includes(e),
) ?? "text") as ButtonEmphasis;

/** Template-owned copy; override any entry through labels. */
const COPY = {
  required: "{label} is required.",
  email: "Enter an email address like name@example.com.",
  minLength: "Use at least {min} characters.",
  submit: "Submit",
  cancel: "Cancel",
  loading: "Loading the form",
};

export type FormTemplateFieldKind =
  | "text"
  | "email"
  | "tel"
  | "url"
  | "textarea"
  | "select"
  | "checkbox"
  | "radio"
  | "switch";

export interface FormTemplateOption {
  value: string;
  label: string;
  /** A second line: a price, a duration. */
  detail?: string;
}

export interface FormTemplateField {
  name: string;
  label: string;
  kind: FormTemplateFieldKind;
  description?: string;
  placeholder?: string;
  required?: boolean;
  autoComplete?: string;
  minLength?: number;
  maxLength?: number;
  /** select and radio choices. */
  options?: FormTemplateOption[];
  defaultValue?: string | boolean;
  /** Extra rule for text kinds: return the message (what is wrong, then how to fix it) or nothing. */
  validate?: (value: string) => string | undefined;
}

export interface FormTemplateGroup {
  id: string;
  title: string;
  description?: ReactNode;
  fields: FormTemplateField[];
}

export type FormTemplateValues = Record<string, string | string[]>;

export interface FormTemplateProps {
  title: string;
  description?: ReactNode;
  groups: FormTemplateGroup[];
  onSubmit?: (values: FormTemplateValues) => void;
  onCancel?: () => void;
  submitLabel?: string;
  /** Server errors by field name; they show beside the fields and in the summary. */
  serverErrors?: Record<string, string>;
  pending?: boolean;
  /**
   * inline: the submit row ends the form. external: the page renders FormActionBar in
   * AppShell's actionBar (pass the same formId to both).
   */
  actionBar?: "inline" | "external";
  /** The form element's id, for FormActionBar. */
  formId?: string;
  /** loading keeps the title, the groups and every label, shows each value as a skeleton in its field's frame, and disables submit until the record arrives. */
  state?: "ready" | "loading";
  labels?: Partial<Record<keyof typeof COPY, string>>;
  className?: string;
}

const TEXT_KINDS = new Set<FormTemplateFieldKind>([
  "text",
  "email",
  "tel",
  "url",
  "textarea",
]);
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export interface FormActionBarProps {
  /** The id of the form the buttons submit. */
  formId: string;
  submitLabel?: string;
  onCancel?: () => void;
  pending?: boolean;
  /** loading disables submit while the form's record loads. */
  state?: "ready" | "loading";
  labels?: Partial<Record<keyof typeof COPY, string>>;
}

/** A field while its value loads: the label and the control's frame at their own size, a skeleton for the value. */
function FieldPlaceholder({ field }: { field: FormTemplateField }) {
  const frame = useFieldFrame({ raised: true });
  if (field.kind === "checkbox" || field.kind === "switch")
    return <Skeleton lines={1} width="long" />;
  if (field.kind === "radio")
    return (
      <div {...frame.rootProps} className={frame.className}>
        <span className={fieldSlots.legend}>
          <span>{field.label}</span>
          <FieldNecessity isRequired={field.required} />
        </span>
        <Skeleton lines={Math.max(field.options?.length ?? 0, 2)} width="half" />
      </div>
    );
  const label = (
    <span className={fieldSlots.label}>
      <span>{field.label}</span>
      <FieldNecessity isRequired={field.required} />
    </span>
  );
  return (
    <div {...frame.rootProps} className={frame.className}>
      {!frame.floating && label}
      <div className={fieldSlots.control}>
        <span className={fieldSlots.inputArea}>
          {frame.floating && label}
          <span className={fieldSlots.input}>
            <Skeleton lines={field.kind === "textarea" ? 3 : 1} width="half" />
          </span>
        </span>
      </div>
      {field.description && <span className={fieldSlots.description}>{field.description}</span>}
    </div>
  );
}

/** The form's submit and cancel buttons, for AppShell's sticky actionBar. */
export function FormActionBar({
  formId,
  submitLabel,
  onCancel,
  pending,
  state = "ready",
  labels,
}: FormActionBarProps) {
  const copy = { ...COPY, ...labels };
  return (
    <ButtonGroup align="end">
      {onCancel && (
        <Button emphasis="text" onPress={onCancel}>
          {copy.cancel}
        </Button>
      )}
      <Button type="submit" form={formId} isPending={pending} isDisabled={state === "loading"}>
        {submitLabel ?? copy.submit}
      </Button>
    </ButtonGroup>
  );
}

/**
 * Grouped fields with inline validation: a field shows its error once it loses focus, then
 * updates on every change. A failed submit shows the error summary, which takes focus.
 */
export function FormTemplate({
  title,
  description,
  groups,
  onSubmit,
  onCancel,
  submitLabel,
  serverErrors,
  pending,
  actionBar = "inline",
  formId,
  state = "ready",
  labels,
  className,
}: FormTemplateProps) {
  const copy = { ...COPY, ...labels };
  const loading = state === "loading";
  const ownId = useId();
  const id = formId ?? ownId;
  const fields = groups.flatMap((g) => g.fields);
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      fields
        .filter((f) => TEXT_KINDS.has(f.kind))
        .map((f) => [
          f.name,
          typeof f.defaultValue === "string" ? f.defaultValue : "",
        ]),
    ),
  );
  const [touched, setTouched] = useState<Set<string>>(new Set());
  const [submitted, setSubmitted] = useState(false);

  const errorOf = (f: FormTemplateField, value: string): string | undefined => {
    const v = value.trim();
    if (f.required && !v) return copy.required.replace("{label}", f.label);
    if (!v) return undefined;
    if (f.kind === "email" && !EMAIL.test(v)) return copy.email;
    if (f.minLength && v.length < f.minLength)
      return copy.minLength.replace("{min}", String(f.minLength));
    return f.validate?.(v);
  };

  const textField = (f: FormTemplateField) => {
    const value = values[f.name] ?? "";
    const error = errorOf(f, value);
    const shown = (touched.has(f.name) || submitted) && Boolean(error);
    const common = {
      name: f.name,
      label: f.label,
      description: f.description,
      placeholder: f.placeholder,
      autoComplete: f.autoComplete,
      isRequired: f.required,
      maxLength: f.maxLength,
      value,
      onChange: (next: string) =>
        setValues((all) => ({ ...all, [f.name]: next })),
      onBlur: () => setTouched((all) => new Set(all).add(f.name)),
      validate: (v: string) => errorOf(f, v) ?? null,
      ...(shown ? { isInvalid: true, errorMessage: error } : {}),
    };
    return f.kind === "textarea" ? (
      <TextArea key={f.name} {...common} showCount={Boolean(f.maxLength)} />
    ) : (
      <TextField
        key={f.name}
        {...common}
        type={f.kind === "text" ? "text" : f.kind}
      />
    );
  };

  const field = (f: FormTemplateField) => {
    if (TEXT_KINDS.has(f.kind)) return textField(f);
    const options = f.options ?? [];
    if (f.kind === "select")
      return (
        <Select
          key={f.name}
          name={f.name}
          label={f.label}
          description={f.description}
          placeholder={f.placeholder}
          isRequired={f.required}
          defaultValue={
            typeof f.defaultValue === "string" ? f.defaultValue : undefined
          }
        >
          {options.map((o) => (
            <SelectItem key={o.value} id={o.value} detail={o.detail}>
              {o.label}
            </SelectItem>
          ))}
        </Select>
      );
    if (f.kind === "radio")
      return (
        <RadioGroup
          key={f.name}
          name={f.name}
          label={f.label}
          description={f.description}
          isRequired={f.required}
          defaultValue={
            typeof f.defaultValue === "string" ? f.defaultValue : undefined
          }
        >
          {options.map((o) => (
            <Radio key={o.value} value={o.value} detail={o.detail}>
              {o.label}
            </Radio>
          ))}
        </RadioGroup>
      );
    if (f.kind === "switch")
      return (
        <Switch
          key={f.name}
          name={f.name}
          value="on"
          description={f.description}
          defaultSelected={f.defaultValue === true}
        >
          {f.label}
        </Switch>
      );
    return (
      <Checkbox
        key={f.name}
        name={f.name}
        value="on"
        description={f.description}
        isRequired={f.required}
        defaultSelected={f.defaultValue === true}
      >
        {f.label}
      </Checkbox>
    );
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const out: FormTemplateValues = {};
    for (const key of new Set(data.keys())) {
      const all = data
        .getAll(key)
        .filter((v): v is string => typeof v === "string");
      out[key] = all.length > 1 ? all : (all[0] ?? "");
    }
    onSubmit?.(out);
  };

  return (
    <Container width="content" spacing="section" className={className}>
      <Grid columns="1" gap="lg">
        <Stack gap="sm">
          <Heading level={1} role="headline.lg">
            {title}
          </Heading>
          {description && (
            <Text as="p" role="body.lg" tone="secondary">
              {description}
            </Text>
          )}
        </Stack>
        {loading ? (
          <Stack gap="md" aria-busy="true">
            <span className="ds-visually-hidden">{copy.loading}</span>
            {groups.map((g) => (
              <Card key={g.id}>
                <Grid as="section" columns="1" gap="lg" aria-labelledby={`${id}-${g.id}`}>
                  <Stack gap="xs">
                    <Heading level={2} role="title.lg" id={`${id}-${g.id}`}>
                      {g.title}
                    </Heading>
                    {g.description && (
                      <Text as="p" role="body.sm" tone="secondary">
                        {g.description}
                      </Text>
                    )}
                  </Stack>
                  <Grid columns="1" gap="md">
                    {g.fields.map((f) => (
                      <FieldPlaceholder key={f.name} field={f} />
                    ))}
                  </Grid>
                </Grid>
              </Card>
            ))}
            {actionBar === "inline" && (
              <ButtonGroup align="end">
                {onCancel && (
                  <Button emphasis={SECONDARY} onPress={onCancel}>
                    {copy.cancel}
                  </Button>
                )}
                <Button isDisabled>{submitLabel ?? copy.submit}</Button>
              </ButtonGroup>
            )}
          </Stack>
        ) : (
        <Form id={id} onSubmit={submit} validationErrors={serverErrors}>
          {groups.map((g) => (
            <Card key={g.id}>
              <Grid as="section" columns="1" gap="lg" aria-labelledby={`${id}-${g.id}`}>
                <Stack gap="xs">
                  <Heading level={2} role="title.lg" id={`${id}-${g.id}`}>
                    {g.title}
                  </Heading>
                  {g.description && (
                    <Text as="p" role="body.sm" tone="secondary">
                      {g.description}
                    </Text>
                  )}
                </Stack>
                <Grid columns="1" gap="md">{g.fields.map(field)}</Grid>
              </Grid>
            </Card>
          ))}
          {actionBar === "inline" && (
            <ButtonGroup align="end">
              {onCancel && (
                <Button emphasis={SECONDARY} onPress={onCancel}>
                  {copy.cancel}
                </Button>
              )}
              <Button
                type="submit"
                isPending={pending}
                onPress={() => setSubmitted(true)}
              >
                {submitLabel ?? copy.submit}
              </Button>
            </ButtonGroup>
          )}
        </Form>
        )}
      </Grid>
    </Container>
  );
}

"use client";
import { useEffect, useId, useRef, useState, type ReactNode, type Ref } from "react";
import { Form as AriaForm, Heading, type FormProps as AriaFormProps } from "react-aria-components";
import { ErrorCircleIcon } from "../../icons/index.js";
import { cx } from "../../lib/cx.js";
import { fieldSlots } from "../field/variants.js";
import { formAttributes, formSlots } from "./variants.js";

export interface FormError {
  /** The id of the element to focus when the link is followed. */
  target: string;
  /** The field's label. */
  label: string;
  message: string;
}

export interface FormProps extends Omit<AriaFormProps, "className" | "style" | "children"> {
  children: ReactNode;
  /** The summary heading. */
  summaryTitle?: string;
  className?: string;
  ref?: Ref<HTMLFormElement>;
}

const COPY = { summaryTitle: "Fix these errors to continue" } as const;

const labelOf = (control: HTMLElement) => {
  const field = control.closest(`.${fieldSlots.root}`);
  const label = field?.querySelector(`.${fieldSlots.label}, .${fieldSlots.legend}`)?.firstElementChild?.textContent;
  const own = control instanceof HTMLInputElement || control instanceof HTMLTextAreaElement || control instanceof HTMLSelectElement ? control.labels?.[0]?.textContent : undefined;
  return (label ?? own ?? control.getAttribute("aria-label") ?? control.getAttribute("name") ?? "").trim();
};

/** The visible element to focus for a control: a hidden select or radio focuses its field. */
const focusTarget = (control: HTMLElement) => {
  if (!control.id) control.id = `ds-form-${Math.random().toString(36).slice(2, 9)}`;
  return control.id;
};

/** Stacks fields; a failed submit shows an error summary that takes focus and links to each field. */
export function Form({ children, summaryTitle, className, ref, onSubmit, validationErrors, ...rest }: FormProps) {
  const [errors, setErrors] = useState<FormError[]>([]);
  const [attempt, setAttempt] = useState(0);
  const formRef = useRef<HTMLFormElement | null>(null);
  const summaryRef = useRef<HTMLDivElement | null>(null);
  const pending = useRef<FormError[]>([]);
  const titleId = useId();
  const { className: root, ...data } = formAttributes({});

  // Server errors (validationErrors) feed the summary after they render next to their fields.
  useEffect(() => {
    const form = formRef.current;
    if (!form || !validationErrors) return;
    const found = Object.entries(validationErrors)
      .flatMap(([name, message]) => {
        const control = form.querySelector<HTMLElement>(`[name="${CSS.escape(name)}"]`);
        return control ? [{ control, message: [message].flat().join(" ") }] : [];
      })
      .sort((a, b) => (a.control.compareDocumentPosition(b.control) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1))
      .map(({ control, message }) => ({ target: focusTarget(control), label: labelOf(control), message }));
    setErrors(found);
  }, [validationErrors]);

  useEffect(() => {
    if (attempt && errors.length) summaryRef.current?.focus();
  }, [attempt, errors]);

  // invalid does not bubble, so the form listens in the capture phase: one event per invalid control.
  useEffect(() => {
    const form = formRef.current;
    if (!form) return;
    const collect = (event: Event) => {
      const control = event.target as HTMLInputElement;
      pending.current.push({ target: focusTarget(control), label: labelOf(control), message: control.validationMessage });
      setTimeout(() => {
        if (!pending.current.length) return;
        const seen = new Set<string>();
        setErrors(pending.current.filter((e) => (seen.has(e.label) ? false : (seen.add(e.label), true))));
        pending.current = [];
        setAttempt((n) => n + 1);
      }, 0);
    };
    form.addEventListener("invalid", collect, true);
    return () => form.removeEventListener("invalid", collect, true);
  }, []);

  return (
    <AriaForm
      ref={(node) => {
        formRef.current = node;
        if (typeof ref === "function") ref(node);
        else if (ref) ref.current = node;
      }}
      {...rest}
      {...data}
      validationErrors={validationErrors}
      className={cx(root, className)}
      onSubmit={(event) => {
        setErrors([]);
        onSubmit?.(event);
      }}
    >
      {errors.length > 0 && (
        <div ref={summaryRef} className={formSlots.summary} tabIndex={-1} role="alert" aria-labelledby={titleId}>
          <div className={formSlots.summaryHeader}>
            <span className={formSlots.summaryIcon} aria-hidden="true">
              <ErrorCircleIcon />
            </span>
            <Heading level={2} id={titleId} className={formSlots.summaryTitle}>
              {summaryTitle ?? COPY.summaryTitle}
            </Heading>
          </div>
          <ul className={formSlots.summaryList}>
            {errors.map((error) => (
              <li key={error.target}>
                <a
                  className={formSlots.summaryLink}
                  href={`#${error.target}`}
                  onClick={(event) => {
                    event.preventDefault();
                    document.getElementById(error.target)?.focus();
                  }}
                >
                  {error.label ? `${error.label}: ${error.message}` : error.message}
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
      {children}
    </AriaForm>
  );
}

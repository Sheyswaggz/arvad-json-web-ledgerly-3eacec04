"use client";
import { Fragment, useEffect, useId, useState, type ReactNode } from "react";
import { Button } from "../../components/button/Button.js";
import { Card } from "../../components/card/Card.js";
import { Container } from "../../components/container/Container.js";
import { Dialog, DialogTrigger } from "../../components/dialog/Dialog.js";
import { Divider } from "../../components/divider/Divider.js";
import { Heading } from "../../components/heading/Heading.js";
import { Link } from "../../components/link/Link.js";
import { Radio, RadioGroup } from "../../components/radio-group/RadioGroup.js";
import { Select, SelectItem } from "../../components/select/Select.js";
import { Skeleton } from "../../components/skeleton/Skeleton.js";
import { useFieldFrame } from "../../components/field/frame.js";
import { fieldSlots } from "../../components/field/variants.js";
import { Stack } from "../../components/stack/Stack.js";
import { Switch } from "../../components/switch/Switch.js";
import { Text } from "../../components/text/Text.js";
import { config } from "../../compositions/config.js";
import { cx } from "../../lib/cx.js";
import { setSoundsEnabled, soundsEnabled } from "../../lib/sound.js";
import { readAppearance, setAppearance, system } from "../../lib/system.js";
import { settingsAttributes, settingsCopy, settingsSlots } from "./variants.js";

export interface SettingsTemplateOption {
  value: string;
  label: string;
  detail?: string;
}

interface RowBase {
  id: string;
  label: string;
  description?: string;
}

export type SettingsTemplateRow =
  | (RowBase & {
      kind: "switch";
      isSelected?: boolean;
      defaultSelected?: boolean;
      onChange?: (on: boolean) => void;
    })
  | (RowBase & {
      kind: "select";
      options: SettingsTemplateOption[];
      value?: string;
      defaultValue?: string;
      onChange?: (value: string) => void;
    })
  | (RowBase & {
      kind: "radio";
      options: SettingsTemplateOption[];
      value?: string;
      defaultValue?: string;
      onChange?: (value: string) => void;
    })
  /** A read-only value with an optional action: the email address and Change. */
  | (RowBase & {
      kind: "text";
      value: ReactNode;
      actionLabel?: string;
      onAction?: () => void;
    });

export interface SettingsTemplateSection {
  id: string;
  title: string;
  description?: ReactNode;
  rows: SettingsTemplateRow[];
  /**
   * This section's own state over the page's: ready for values known without a fetch (the account's
   * email, a switch saved in this browser) while the saved sections load; loading for one section that
   * reloads on a ready page.
   */
  state?: "ready" | "loading";
}

export interface SettingsTemplateProps {
  title: string;
  description?: ReactNode;
  sections: SettingsTemplateSection[];
  /** The Language row; hidden when there is only one locale. */
  locales?: { code: string; label: string }[];
  locale?: string;
  onLocaleChange?: (code: string) => void;
  /** Shows the Delete account row; called after the person confirms. */
  onDeleteAccount?: () => void;
  /** loading keeps each section and row label and shows skeletons for the saved values until they arrive. */
  state?: "ready" | "loading";
  labels?: Partial<Record<keyof typeof settingsCopy, string>>;
  className?: string;
}

type Mode = "light" | "dark" | "system";

/** A row while its saved value loads: its label stays, its control is a skeleton of the control's size. */
function RowPlaceholder({ row }: { row: SettingsTemplateRow }) {
  if (row.kind === "switch")
    return (
      <div className={settingsSlots.toggleRow}>
        <span className={settingsSlots.toggleText}>
          <Text role="body.md">{row.label}</Text>
          {row.description && (
            <Text role="body.sm" tone="secondary">
              {row.description}
            </Text>
          )}
        </span>
        <span className={settingsSlots.toggle}>
          <Skeleton shape="fill" />
        </span>
      </div>
    );
  if (row.kind === "text")
    return (
      <Stack direction="row" justify="between" align="center" gap="md" wrap="wrap">
        <Stack gap="xs" className={settingsSlots.toggleText}>
          <Text role="label.lg">{row.label}</Text>
          <Skeleton lines={1} width="half" />
          {row.description && (
            <Text as="p" role="body.sm" tone="secondary">
              {row.description}
            </Text>
          )}
        </Stack>
      </Stack>
    );
  return <FieldPlaceholder row={row} />;
}

/** A select or radio row while its value loads: the field's own frame, the value as a skeleton. */
function FieldPlaceholder({ row }: { row: Extract<SettingsTemplateRow, { kind: "select" | "radio" }> }) {
  const frame = useFieldFrame({ raised: true });
  const label = <span className={row.kind === "radio" ? fieldSlots.legend : fieldSlots.label}>{row.label}</span>;
  return (
    <div {...frame.rootProps} className={frame.className}>
      {(row.kind === "radio" || !frame.floating) && label}
      {row.kind === "select" ? (
        <div className={fieldSlots.control}>
          <span className={fieldSlots.inputArea}>
            {frame.floating && label}
            <span className={fieldSlots.input}>
              <Skeleton lines={1} width="half" />
            </span>
          </span>
        </div>
      ) : (
        <Skeleton lines={row.options.length} width="half" />
      )}
      {row.description && <span className={fieldSlots.description}>{row.description}</span>}
    </div>
  );
}

function Row({ row }: { row: SettingsTemplateRow }) {
  switch (row.kind) {
    case "switch":
      return (
        <Switch
          layout="trailing"
          description={row.description}
          isSelected={row.isSelected}
          defaultSelected={row.defaultSelected}
          onChange={row.onChange}
        >
          {row.label}
        </Switch>
      );
    case "select":
      return (
        <Select
          label={row.label}
          description={row.description}
          value={row.value}
          defaultValue={row.defaultValue}
          onChange={(v) => v != null && row.onChange?.(String(v))}
        >
          {row.options.map((o) => (
            <SelectItem key={o.value} id={o.value} detail={o.detail}>
              {o.label}
            </SelectItem>
          ))}
        </Select>
      );
    case "radio":
      return (
        <RadioGroup
          label={row.label}
          description={row.description}
          value={row.value}
          defaultValue={row.defaultValue}
          onChange={row.onChange}
        >
          {row.options.map((o) => (
            <Radio key={o.value} value={o.value} detail={o.detail}>
              {o.label}
            </Radio>
          ))}
        </RadioGroup>
      );
    case "text":
      return (
        <Stack
          direction="row"
          justify="between"
          align="center"
          gap="md"
          wrap="wrap"
        >
          <Stack gap="xs">
            <Text role="label.lg">{row.label}</Text>
            <Text tone="secondary">{row.value}</Text>
            {row.description && (
              <Text as="p" role="body.sm" tone="secondary">
                {row.description}
              </Text>
            )}
          </Stack>
          {row.actionLabel && (
            <Button emphasis="text" onPress={row.onAction}>
              {row.actionLabel}
            </Button>
          )}
        </Stack>
      );
  }
}

/** Settings sections with side navigation, plus the engine-owned preference and account rows. */
export function SettingsTemplate({
  title,
  description,
  sections,
  locales = [],
  locale,
  onLocaleChange,
  onDeleteAccount,
  state = "ready",
  labels,
  className,
}: SettingsTemplateProps) {
  const sectionLoading = (s: SettingsTemplateSection) => (s.state ?? state) === "loading";
  const copy = { ...settingsCopy, ...labels };
  const id = useId();
  const { className: root, ...data } = settingsAttributes({});
  const twoModes = (system.modes as readonly string[]).length > 1;
  const hasSounds = (system.sound as string) !== "off";
  const [mode, setMode] = useState<Mode>("system");
  const [reduce, setReduce] = useState(false);
  const [sounds, setSounds] = useState(true);

  // Saved settings live in the browser, so they are read after mount (SSR renders the defaults).
  useEffect(() => {
    const saved = readAppearance();
    setMode(saved.mode);
    setReduce(saved.motion === "reduce");
    setSounds(soundsEnabled());
  }, []);

  const preferences: SettingsTemplateSection = {
    id: "preferences",
    title: copy.preferences,
    rows: [],
  };
  const preferenceRows: ReactNode[] = [
    twoModes && (
      <RadioGroup
        key="appearance"
        label={copy.appearance}
        orientation="horizontal"
        value={mode}
        onChange={(v) => {
          setMode(v as Mode);
          setAppearance({ mode: v as Mode });
        }}
      >
        <Radio value="light">{config.copy.appearance.light}</Radio>
        <Radio value="dark">{config.copy.appearance.dark}</Radio>
        <Radio value="system">{config.copy.appearance.system}</Radio>
      </RadioGroup>
    ),
    <Switch
      key="motion"
      layout="trailing"
      description={copy.reduceMotionHelp}
      isSelected={reduce}
      onChange={(on) => {
        setReduce(on);
        setAppearance({ motion: on ? "reduce" : "system" });
      }}
    >
      {copy.reduceMotion}
    </Switch>,
    hasSounds && (
      <Switch
        key="sounds"
        layout="trailing"
        description={copy.soundsHelp}
        isSelected={sounds}
        onChange={(on) => {
          setSounds(on);
          setSoundsEnabled(on);
        }}
      >
        {copy.sounds}
      </Switch>
    ),
    locales.length > 1 && (
      <Select
        key="language"
        label={copy.language}
        value={locale}
        onChange={(v) => v != null && onLocaleChange?.(String(v))}
      >
        {locales.map((l) => (
          <SelectItem key={l.code} id={l.code}>
            {l.label}
          </SelectItem>
        ))}
      </Select>
    ),
  ].filter(Boolean);

  const all = [
    ...sections,
    preferences,
    ...(onDeleteAccount
      ? [{ id: "account", title: copy.account, rows: [] }]
      : []),
  ];
  const anchor = (sectionId: string) => `${id.replace(/[^a-zA-Z0-9]/g, "")}-${sectionId}`;

  const section = (s: SettingsTemplateSection, body: ReactNode, busy = false) => (
    <section
      key={s.id}
      id={anchor(s.id)}
      className={settingsSlots.section}
      aria-labelledby={`${anchor(s.id)}-title`}
      aria-busy={busy || undefined}
    >
      <Card>
        <Stack gap="lg">
          <Stack gap="xs">
            <Heading
              level={2}
              role="title.lg"
              id={`${anchor(s.id)}-title`}
              className={settingsSlots.heading}
            >
              {s.title}
            </Heading>
            {s.description && (
              <Text as="p" role="body.sm" tone="secondary">
                {s.description}
              </Text>
            )}
          </Stack>
          <div className={settingsSlots.rows}>{body}</div>
        </Stack>
      </Card>
    </section>
  );
  const withDividers = (nodes: ReactNode[]) =>
    nodes.map((n, i) => (
      <Fragment key={i}>
        {i > 0 && <Divider decorative />}
        {n}
      </Fragment>
    ));

  return (
    <Container width="app" spacing="section" className={className}>
      <div {...data} className={cx(root)}>
        <Stack gap="sm">
          <Heading
            level={1}
            role="headline.lg"
            className={settingsSlots.heading}
          >
            {title}
          </Heading>
          {description && (
            <Text as="p" role="body.lg" tone="secondary">
              {description}
            </Text>
          )}
        </Stack>
        <div className={settingsSlots.columns}>
          <nav className={settingsSlots.nav} aria-label={copy.sectionsLabel}>
            <ul className={settingsSlots.links}>
              {all.map((s) => (
                <li key={s.id}>
                  <Link href={`#${anchor(s.id)}`}>{s.title}</Link>
                </li>
              ))}
            </ul>
          </nav>
          <div className={settingsSlots.sections}>
            {sections.some(sectionLoading) && <span className="ds-visually-hidden">{copy.loading}</span>}
            {sections.map((s) =>
              section(
                s,
                withDividers(s.rows.map((r) => (sectionLoading(s) ? <RowPlaceholder key={r.id} row={r} /> : <Row key={r.id} row={r} />))),
                sectionLoading(s),
              ),
            )}
            {section(preferences, withDividers(preferenceRows))}
            {onDeleteAccount &&
              section(
                { id: "account", title: copy.account, rows: [] },
                <Stack
                  direction="row"
                  justify="between"
                  align="center"
                  gap="md"
                  wrap="wrap"
                >
                  <Text as="p" tone="secondary">
                    {copy.deleteHelp}
                  </Text>
                  <DialogTrigger>
                    <Button emphasis="danger">{copy.deleteAccount}</Button>
                    <Dialog
                      kind="alert"
                      title={copy.deleteTitle}
                      actions={(close) => (
                        <>
                          <Button emphasis="text" onPress={close}>
                            {copy.cancel}
                          </Button>
                          <Button
                            emphasis="danger"
                            onPress={() => {
                              close();
                              onDeleteAccount();
                            }}
                          >
                            {copy.deleteAccount}
                          </Button>
                        </>
                      )}
                    >
                      <Text as="p">{copy.deleteBody}</Text>
                    </Dialog>
                  </DialogTrigger>
                </Stack>,
              )}
          </div>
        </div>
      </div>
    </Container>
  );
}

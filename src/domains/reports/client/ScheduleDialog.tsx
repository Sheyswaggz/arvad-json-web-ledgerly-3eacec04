import {
  Button,
  Checkbox,
  CheckboxGroup,
  Dialog,
  Form,
  InlineNotification,
  NumberField,
  Select,
  SelectItem,
  showToast,
  Stack,
  Text,
} from "@app/ds";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouteContext } from "@tanstack/react-router";
import { useState } from "react";
import { appNow, orpc, t, usePeople, type MessageKey } from "../../../shell/api/client";
import { MAX_RECIPIENTS } from "../shared/limits";
import { nextSlot, type Frequency } from "../shared/schedule";
import { weekdayLabel } from "./copy";

const FORM_ID = "reports-schedule";
const FREQUENCIES: readonly Frequency[] = ["daily", "weekly", "monthly"];
const WEEKDAYS = [1, 2, 3, 4, 5, 6, 0];
const HOURS = Array.from({ length: 24 }, (_, h) => h);

/** The values a schedule starts with: weekly on Monday at 08:00 UTC, to the person making it. */
export interface ScheduleValues {
  /** The schedule being changed; absent for a new one. */
  id?: string;
  frequency: Frequency;
  weekday: number;
  monthDay: number;
  hour: number;
  recipients: string[];
}

const hourLabel = (h: number) => `${String(h).padStart(2, "0")}:00`;

/** Emails a report on a timing to chosen members; a new schedule or changes to one. */
export function ScheduleDialog({
  reportId,
  reportName,
  initial,
  onClose,
}: {
  reportId: string;
  reportName: string;
  initial?: ScheduleValues;
  onClose(): void;
}) {
  const queryClient = useQueryClient();
  const { me } = useRouteContext({ from: "/_app" });
  const people = usePeople();
  const [values, setValues] = useState<ScheduleValues>(
    initial ?? {
      frequency: "weekly",
      weekday: 1,
      monthDay: 1,
      hour: 8,
      recipients: [me.user.id],
    },
  );
  const [showErrors, setShowErrors] = useState(false);
  const done = async (title: MessageKey) => {
    await queryClient.invalidateQueries({ queryKey: orpc.reports.key() });
    showToast({ tone: "success", title: t(title, { name: reportName }) });
    onClose();
  };
  const failed = () => showToast({ tone: "danger", title: t("reports.schedule.failed") });
  const create = useMutation(
    orpc.reports.schedules.create.mutationOptions({
      onSuccess: () => done("reports.schedule.created"),
      onError: failed,
    }),
  );
  const update = useMutation(
    orpc.reports.schedules.update.mutationOptions({
      onSuccess: () => done("reports.schedule.updated"),
      onError: failed,
    }),
  );
  const set = (next: Partial<ScheduleValues>) => setValues((v) => ({ ...v, ...next }));
  const noRecipients = values.recipients.length === 0;
  const next = nextSlot(values, appNow());
  const submit = () => {
    setShowErrors(true);
    if (noRecipients) return;
    const fields = {
      frequency: values.frequency,
      weekday: values.weekday,
      monthDay: values.monthDay,
      hour: values.hour,
      recipients: values.recipients,
    };
    if (values.id) update.mutate({ id: values.id, ...fields });
    else
      create.mutate({
        report: reportId,
        ...fields,
        status: "active",
        lastSentAt: null,
      });
  };
  return (
    <Dialog
      title={t(values.id ? "reports.schedule.editTitle" : "reports.schedule.title")}
      isOpen
      onOpenChange={(open) => !open && onClose()}
      actions={(close) => (
        <>
          <Button emphasis="text" onPress={close}>
            {t("reports.schedule.cancel")}
          </Button>
          <Button type="submit" form={FORM_ID} isPending={create.isPending || update.isPending}>
            {t(values.id ? "reports.schedule.save" : "reports.schedule.submit")}
          </Button>
        </>
      )}
    >
      <Form
        id={FORM_ID}
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <Stack gap="md">
          <Text role="body.md" tone="secondary">
            {t("reports.schedule.lead", { name: reportName })}
          </Text>
          <Select
            label={t("reports.schedule.frequency")}
            selectedKey={values.frequency}
            onSelectionChange={(k) => {
              const f = FREQUENCIES.find((x) => x === k);
              if (f) set({ frequency: f });
            }}
          >
            {FREQUENCIES.map((f) => (
              <SelectItem key={f} id={f}>
                {t(`reports.schedule.frequency.${f}`)}
              </SelectItem>
            ))}
          </Select>
          {values.frequency === "weekly" && (
            <Select
              label={t("reports.schedule.weekday")}
              selectedKey={String(values.weekday)}
              onSelectionChange={(k) => set({ weekday: Number(k) })}
            >
              {WEEKDAYS.map((d) => (
                <SelectItem key={d} id={String(d)}>
                  {weekdayLabel(d)}
                </SelectItem>
              ))}
            </Select>
          )}
          {values.frequency === "monthly" && (
            <NumberField
              label={t("reports.schedule.monthDay")}
              description={t("reports.schedule.monthDayHelp")}
              minValue={1}
              maxValue={28}
              value={values.monthDay}
              onChange={(v) =>
                Number.isFinite(v) && set({ monthDay: Math.min(28, Math.max(1, Math.round(v))) })
              }
            />
          )}
          <Select
            label={t("reports.schedule.hour")}
            description={t("reports.schedule.hourHelp")}
            selectedKey={String(values.hour)}
            onSelectionChange={(k) => set({ hour: Number(k) })}
          >
            {HOURS.map((h) => (
              <SelectItem key={h} id={String(h)}>
                {hourLabel(h)}
              </SelectItem>
            ))}
          </Select>
          <CheckboxGroup
            label={t("reports.schedule.recipients")}
            description={t("reports.schedule.recipientsHelp", {
              max: String(MAX_RECIPIENTS),
            })}
            value={values.recipients}
            onChange={(ids) => set({ recipients: ids.slice(0, MAX_RECIPIENTS) })}
            isInvalid={showErrors && noRecipients}
            errorMessage={t("reports.schedule.recipientsMissing")}
          >
            {[...people].map(([id, name]) => (
              <Checkbox key={id} value={id}>
                {name}
              </Checkbox>
            ))}
          </CheckboxGroup>
          <InlineNotification
            tone="info"
            title={t("reports.schedule.next", {
              when: next.toLocaleString("en-GB", {
                dateStyle: "medium",
                timeStyle: "short",
                timeZone: "UTC",
              }),
            })}
          />
        </Stack>
      </Form>
    </Dialog>
  );
}

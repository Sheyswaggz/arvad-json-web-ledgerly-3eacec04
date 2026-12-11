import type { DetailTemplateSection } from "@app/ds";
import type { ActivityField } from "../../../client/record-activity";

export type { ActivityField, ActivityFieldKind } from "../../../client/record-activity";

export interface RecordActivityProps {
  /** The record's entity, `<module>.<entity>`, as its audit kinds name it. */
  entity: string;
  /** The record as the page loaded it; a new `updatedAt` reloads the activity, so a change shows at once. */
  record: { id: string; updatedAt: string };
  /** The fields whose changes the activity lists, in the order it lists them. */
  fields: Readonly<Record<string, ActivityField>>;
}

/** The audit facet is off: a record has no history to show. */
export function RecordActivity(_props: RecordActivityProps) {
  return null;
}

/** The audit facet is off: the detail page has no activity section. */
export function recordActivity(_props: RecordActivityProps): DetailTemplateSection[] {
  return [];
}

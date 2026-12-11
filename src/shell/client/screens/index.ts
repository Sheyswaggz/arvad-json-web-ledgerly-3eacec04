// The custom-screen host: what a screen route draws (ScreenHost over its registry) and the only API a section
// component draws with (frame, values, presses, URL state and data hooks), exported through shell/api/client.
export { ScreenHost, ScreenView, RenderSection } from "./ScreenHost";
export {
  SectionFrame,
  SectionSkeleton,
  presenceOf,
  type FirstVisit,
  type SkeletonKind,
} from "./SectionFrame";
export { OutputValue, OutputImage, useValueView, type ValuePlace } from "./OutputValue";
export { ActionButton, usePress, pressOf, screenPath, type Press } from "./ActionButton";
export { BlockRenderer } from "./BlockRenderer";
export { useSectionSearch, sectionKey } from "./search";
export {
  useListSource,
  useAggregate,
  useActivity,
  useRowAction,
  useOutputs,
  useSourceMove,
  fillPath,
  LIST_LIMIT_MAX,
  type SectionState,
  type SourceRow,
  type ListState,
  type AggregateState,
  type ActivityLine,
  type ActivityState,
} from "./data";
export { alignOf, TAGS_SHOWN, valueView, type ValueView } from "./values";
export {
  ScreenProvider,
  useScreenHost,
  useSectionSlot,
  type ScreenHostValue,
  type ScreenLayout,
  type Settled,
} from "./context";
export {
  screenTestHost,
  ScreenTestFrame,
  testQueryClient,
  type FixtureAnswer,
  type TestHostLog,
} from "./testing";
export type {
  ScreenRegistry,
  SourceEntry,
  ListSourceEntry,
  AggregateSourceEntry,
  ActivitySourceEntry,
  OutputEntry,
  OutputKind,
  ValueLabel,
  RowActionEntry,
  RouteEntry,
  ScreenEntry,
  LinkEntry,
  BlockDescriptor,
  SectionProps,
  SectionComponent,
} from "./registry";
export type * from "./spec";

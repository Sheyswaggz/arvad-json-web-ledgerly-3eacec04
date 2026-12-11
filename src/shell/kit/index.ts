// The shell's page blocks (research/ui-quality.md §4): every shell page and module screen builds its page
// from these and the design system's templates, so pages share one anatomy.
export { AppIcon, hasIcon } from "./icon";
export { GlyphTile } from "./GlyphTile";
export { glyphInitial, glyphTone } from "./glyph";
export { KeyChord } from "./KeyChord";
export { chordParts, chordText, appleKeyboard } from "./keys";
export {
  RecentList,
  RecentListSkeleton,
  recentRows,
  recentTitle,
  RECENT_LIMIT,
  type RecentRow,
} from "./RecentList";
export {
  QuickActions,
  QuickActionsSkeleton,
  quickActionIds,
  splitQuickActions,
  QUICK_ACTIONS_MAX,
  type QuickAction,
} from "./QuickActions";
export { PageHeader, type PageAction } from "./PageHeader";
export { PersonCell } from "./PersonCell";
export { RelativeTime, relative } from "./RelativeTime";
export { Sparkline } from "./Sparkline";
export { StatCard, deltaOf, type Trend } from "./StatCard";
export { moneyFormat } from "./money";
export { durationFormat, statFormat } from "./stat-format";
export { StatusPill, type Tone } from "./StatusPill";
export { ActivityFeed, type ActivityEntry } from "./ActivityFeed";
export { Checklist, ChecklistSkeleton, type ChecklistItem } from "./Checklist";
export { useWide } from "./useWide";
export { useSpamTrap, type SpamGuardFields } from "./SpamTrap";
export { listSort, tableSort, type ListSort, type TableSortDescriptor } from "./list-sort";
export { cachedRow, RecordState, type RecordSkeleton } from "./RecordState";
export { UpgradePrompt, usePlanLock, type PlanLock } from "./UpgradePrompt";
export {
  Loading,
  LOADING_DELAY_MS,
  PageSkeleton,
  SkeletonCard,
  SkeletonLine,
  type LineRole,
} from "./Loading";

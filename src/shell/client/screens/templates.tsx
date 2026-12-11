import type { ReactNode } from "react";
import type { RegionId } from "./spec";
import "./screens.css";

/** A template's regions, each already drawn; an absent region draws nothing. */
export type RegionViews = Partial<Record<RegionId, ReactNode>>;

/**
 * A dashboard of one area: the figures, the alerts under them, then the main column with a side panel beside it
 * where the frame has room for both (about 1280 px wide), else the panel under the main column.
 */
export function OverviewTemplate({ regions }: { regions: RegionViews }) {
  return (
    <div className="screen-template" data-template="overview">
      {regions.summary}
      {regions.alerts}
      {(regions.main || regions.side) && (
        <div className="screen-columns">
          {regions.main}
          {regions.side}
        </div>
      )}
    </div>
  );
}

/** One collection of records, with optional figures above it. */
export function CollectionTemplate({ regions }: { regions: RegionViews }) {
  return (
    <div className="screen-template" data-template="collection">
      {regions.summary}
      {regions.main}
    </div>
  );
}

/**
 * A reading column: the lead, then a stream of sections, at the reading width from the page's left edge, so its
 * header lines up with every other page's.
 */
export function FeedTemplate({ regions }: { regions: RegionViews }) {
  return (
    <div className="screen-template" data-template="feed">
      {regions.lead}
      {regions.main}
    </div>
  );
}

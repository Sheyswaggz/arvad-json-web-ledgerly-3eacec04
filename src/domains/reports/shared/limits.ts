// Bounds the manifest's schemas and the code share; this file imports nothing, so the manifest can read it.

/** The most categories a result keeps. */
export const MAX_CATEGORIES = 120;
/** The most series a result keeps; the chart draws up to eight. */
export const MAX_SERIES = 8;
/** The most characters a run's outcome takes as JSON in a report row's `result`. */
export const OUTCOME_MAX = 120_000;
/** The most filters one report holds. */
export const MAX_FILTERS = 12;
/** The most people one schedule emails. */
export const MAX_RECIPIENTS = 10;

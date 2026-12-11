// Generated from the recipe and the definition's choices; do not edit.
export const boardOptions = {
} as const;


export interface BoardVariantProps {
}

export const boardDefaults = {} as const;

/** The root's class and data attributes for these variant props. */
export function boardAttributes(props: BoardVariantProps): Record<string, string> {
  return {
    className: "ds-board",
  };
}

/** Component-owned copy (English), from the recipe. */
export const boardCopy = {"count":"{count} cards","one":"1 card","empty":"No cards","move":"Move {card}","moveTo":"Move to {lane}","drag":"Drag {card}","loading":"Loading cards","scrollBack":"Scroll lanes back","scrollForward":"Scroll lanes forward"} as const;

/** Slot class names. */
export const boardSlots = {"root":"ds-board","lanes":"ds-board-lanes","fadeStart":"ds-board-fade-start","fadeEnd":"ds-board-fade-end","fadeBoth":"ds-board-fade-both","scrollBack":"ds-board-scroll-back","scrollForward":"ds-board-scroll-forward","lane":"ds-board-lane","laneHeader":"ds-board-lane-header","laneTitle":"ds-board-lane-title","laneCount":"ds-board-lane-count","cardItem":"ds-board-card-item","card":"ds-board-card","cardText":"ds-board-card-text","cardMeta":"ds-board-card-meta","cardEmphasis":"ds-board-card-emphasis","cardFact":"ds-board-card-fact","cardFactIcon":"ds-board-card-fact-icon","cardAvatar":"ds-board-card-avatar","cardMove":"ds-board-card-move","placeholders":"ds-board-placeholders","placeholder":"ds-board-placeholder","placeholderText":"ds-board-placeholder-text"} as const;

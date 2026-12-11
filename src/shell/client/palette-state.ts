import { useCallback, useReducer } from "react";

/** The command palette as the frame holds it. */
export interface PaletteState {
  /** Whether it is open. */
  open: boolean;
  /** What is typed in its field. */
  query: string;
}

/** What changes it: opening or closing it, and typing. */
export type PaletteEvent = { kind: "open-change"; open: boolean } | { kind: "type"; query: string };

/** The next state: closing clears what was typed, so the palette opens on an empty field. */
export function paletteReducer(state: PaletteState, event: PaletteEvent): PaletteState {
  if (event.kind === "type")
    return state.query === event.query ? state : { ...state, query: event.query };
  if (event.open === state.open) return state;
  return event.open ? { open: true, query: state.query } : { open: false, query: "" };
}

/** The palette's open state and its query, for the palette's controlled `isOpen` and `query`. */
export function usePaletteState() {
  const [state, dispatch] = useReducer(paletteReducer, {
    open: false,
    query: "",
  });
  const setOpen = useCallback((open: boolean) => dispatch({ kind: "open-change", open }), []);
  const setQuery = useCallback((query: string) => dispatch({ kind: "type", query }), []);
  return { ...state, setOpen, setQuery };
}

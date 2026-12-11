import { Button, Stack } from "@app/ds";
import { useLocation } from "@tanstack/react-router";
import { ACTIONS, EMPTY_STATES } from "../../generated/registry";
import { useActions } from "./actions";
import { t, type MessageKey } from "./i18n";

/** The empty state's button a module declared for the current route, when this person may run it. */
export function EmptyAction() {
  const { pathname } = useLocation();
  const actions = useActions();
  const entry = EMPTY_STATES[pathname];
  if (!entry || !ACTIONS[entry.action] || !actions.allowed(entry.action)) return null;
  return (
    // Under the empty state, centred and at its own width (never stretched across the page).
    <Stack align="center">
      <Button onPress={() => actions.run(entry.action)}>{t(entry.label as MessageKey)}</Button>
    </Stack>
  );
}

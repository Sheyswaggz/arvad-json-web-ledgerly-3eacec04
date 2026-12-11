import { Button, Dialog, Heading, InlineNotification, Stack, Text } from "@app/ds";
import { useRouter } from "@tanstack/react-router";
import { ACTIONS, NAV, PALETTE, SHORTCUTS } from "../../generated/registry";
import { KeyChord } from "../kit";
import { useActions } from "./actions";
import { t, type MessageKey } from "./i18n";
import { characterShortcutsOn, SHELL_KEYS } from "./shortcuts";
import { pageUnder } from "./search-hits";
import { shortcutGroups } from "./shortcut-list";

const label = (key: string) => t(key as MessageKey);

/**
 * Every keyboard shortcut the person may use, grouped as the command palette groups their actions, each with its
 * keys. With single-key shortcuts off it says so and links to the setting that turns them back on.
 */
export function ShortcutsDialog({
  isOpen,
  onOpenChange,
}: {
  isOpen: boolean;
  onOpenChange(open: boolean): void;
}) {
  const actions = useActions();
  const router = useRouter();
  const pages = NAV.flatMap((s) => s.items);
  const groups = shortcutGroups({
    shell: SHELL_KEYS.map((s) => ({ keys: s.keys, label: t(s.label) })),
    shortcuts: SHORTCUTS,
    palette: PALETTE,
    allowed: actions.allowed,
    actionLabel: (id) => label(ACTIONS[id]?.label ?? id),
    sectionTitle: label,
    pageOf: (route) => {
      const page = pageUnder(route, pages);
      return page
        ? t("shell.shortcuts.onPage", { page: label(page.label) })
        : t("shell.shortcuts.onOnePage");
    },
    generalTitle: t("shell.shortcuts.general"),
    otherTitle: t("shell.palette.more"),
  });
  const characters = characterShortcutsOn();
  return (
    <Dialog
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      isDismissable
      size="md"
      title={t("shell.shortcuts.title")}
      closeLabel={t("shell.shortcuts.close")}
      actions={(close) => <Button onPress={close}>{t("shell.shortcuts.close")}</Button>}
    >
      <Stack gap="lg">
        {!characters && (
          <InlineNotification
            tone="info"
            title={t("shell.shortcuts.off")}
            actions={[
              {
                label: t("shell.shortcuts.openSettings"),
                onPress: () => {
                  onOpenChange(false);
                  void router.navigate({ to: "/settings" });
                },
              },
            ]}
          />
        )}
        {groups.map((g) => (
          <Stack key={g.id} as="section" gap="sm" aria-labelledby={`shell-shortcuts-${g.id}`}>
            <Heading level={3} role="title.sm" id={`shell-shortcuts-${g.id}`}>
              {g.title}
            </Heading>
            <Stack as="ul" gap="sm">
              {g.rows.map((r) => (
                <Stack as="li" key={r.id} direction="row" justify="between" align="center" gap="md">
                  <Stack gap="none">
                    <Text role="body.md">{r.label}</Text>
                    {r.where && (
                      <Text role="caption" tone="secondary">
                        {r.where}
                      </Text>
                    )}
                  </Stack>
                  <KeyChord keys={r.keys} />
                </Stack>
              ))}
            </Stack>
          </Stack>
        ))}
      </Stack>
    </Dialog>
  );
}

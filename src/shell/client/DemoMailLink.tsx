import { Badge, LinkButton, Stack } from "@app/ds";
import { t } from "./i18n";
import "./DemoBar.css";

/**
 * The demo bar's link to the demo mail with its unread count. The count's room is held while the count loads and
 * while nothing is unread, so its arrival never rewraps the bar's controls on a narrow screen.
 */
export function DemoMailLink({ unread }: { unread: number }) {
  return (
    <LinkButton emphasis="text" size="sm" href="/demo-mail">
      <Stack as="span" direction="row" gap="xs" align="center">
        {t("shell.demo.mail.open")}
        {unread > 0 ? (
          // The badge announces what the count counts, so the name keeps the visible words (WCAG 2.5.3).
          <Badge
            kind="count"
            tone="primary"
            emphasis="tonal"
            count={unread}
            label={
              unread === 1
                ? t("shell.demo.mail.unreadOne")
                : t("shell.demo.mail.unreadMany", { count: String(unread) })
            }
          />
        ) : (
          <Badge
            kind="count"
            tone="primary"
            emphasis="tonal"
            count={0}
            className="shell-demo-mail-count-held"
          />
        )}
      </Stack>
    </LinkButton>
  );
}

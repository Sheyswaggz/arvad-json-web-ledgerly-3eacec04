import { IconButton, Menu, MenuItem, MenuTrigger } from "@app/ds";
import { MoreHorizontalIcon } from "@app/ds/icons";

/** One row's actions behind a compact menu button, so a list row keeps a single action control. */
export function RowMenu({
  label,
  items,
}: {
  /** The button's accessible name, naming the row: "Actions for Copywriting". */
  label: string;
  items: readonly {
    id: string;
    label: string;
    danger?: boolean;
    onAction(): void;
  }[];
}) {
  return (
    <MenuTrigger>
      <IconButton label={label} size="sm">
        <MoreHorizontalIcon />
      </IconButton>
      <Menu onAction={(key) => items.find((i) => i.id === key)?.onAction()}>
        {items.map((i) => (
          <MenuItem key={i.id} id={i.id} tone={i.danger ? "danger" : "default"}>
            {i.label}
          </MenuItem>
        ))}
      </Menu>
    </MenuTrigger>
  );
}

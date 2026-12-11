"use client";
import type { Selection } from "react-aria-components";
import { Button } from "../../components/button/Button.js";
import {
  Menu,
  MenuItem,
  MenuSection,
  MenuSeparator,
  MenuTrigger,
} from "../../components/menu/Menu.js";
import { BuildingIcon, ChevronDownIcon, PlusIcon } from "../../icons/index.js";
import { emphasisOf } from "./shared.js";
import { navigationAttributes, navigationCopy, navigationSlots as slots } from "./variants.js";

/** The create item's key: outside any id an app gives a workspace. */
const CREATE = "ds-workspace-create";

export interface Workspace {
  id: string;
  name: string;
  /** A second line under the name: the person's role, a member count. */
  detail?: string;
}

export interface WorkspaceSwitcherProps {
  /** The workspaces the person belongs to, in the order to list them. */
  workspaces: readonly Workspace[];
  /** The current workspace's id. */
  value: string;
  /** Called with the chosen workspace's id; the app switches and reloads its data. */
  onChange: (id: string) => void;
  /** Adds a "New workspace" item that calls this. */
  onCreate?: () => void;
  /** The menu's name; the trigger reads "<label>: <current workspace>". */
  label?: string;
  /** The create item's text. */
  createLabel?: string;
}

/**
 * The current workspace as a button that opens the list of the person's workspaces. Choosing one
 * calls onChange; the app owns the current workspace, so the switcher holds no state of its own.
 */
export function WorkspaceSwitcher({
  workspaces,
  value,
  onChange,
  onCreate,
  label = navigationCopy.workspace,
  createLabel = navigationCopy.newWorkspace,
}: WorkspaceSwitcherProps) {
  const current = workspaces.find((w) => w.id === value) ?? workspaces[0];
  if (!current) return null;
  const { className: root, ...data } = navigationAttributes({ container: "switcher" });
  return (
    <span {...data} className={root}>
    <MenuTrigger>
      <Button
        emphasis={emphasisOf("text")}
        leadingIcon={<BuildingIcon />}
        trailingIcon={<ChevronDownIcon />}
        aria-label={`${label}: ${current.name}`}
        className={slots.workspace}
      >
        <span className={slots.workspaceName}>{current.name}</span>
      </Button>
      <Menu
        aria-label={label}
        placement="bottom start"
        onAction={(key) => key === CREATE && onCreate?.()}
      >
        <MenuSection
          aria-label={label}
          selectionMode="single"
          disallowEmptySelection
          selectedKeys={[current.id]}
          onSelectionChange={(keys: Selection) => {
            const next =
              keys === "all"
                ? undefined
                : (keys.values().next().value as string | undefined);
            if (next && next !== current.id) onChange(next);
          }}
        >
          {workspaces.map((w) => (
            <MenuItem key={w.id} id={w.id} description={w.detail}>
              {w.name}
            </MenuItem>
          ))}
        </MenuSection>
        {onCreate && (
          <>
            <MenuSeparator />
            <MenuSection aria-label={createLabel}>
              <MenuItem id={CREATE} icon={<PlusIcon />}>
                {createLabel}
              </MenuItem>
            </MenuSection>
          </>
        )}
      </Menu>
    </MenuTrigger>
    </span>
  );
}

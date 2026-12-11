"use client";
import { useState } from "react";
import { cx } from "../../lib/cx.js";
import { Tag, TagGroup } from "../tag/TagGroup.js";
import { TextField } from "../text-field/TextField.js";
import { tagFieldAttributes, tagFieldCopy } from "./variants.js";

export interface TagFieldProps {
  /** The field's visible label ("Skills"). */
  label: string;
  /** Reads the label to screen readers only, where something on screen already names the field; it still names the control. */
  labelHidden?: boolean;
  /** The tags; controlled with onChange. */
  value?: string[];
  defaultValue?: string[];
  onChange?: (tags: string[]) => void;
  /** Below the field; default "Press Enter to add". */
  description?: string;
  placeholder?: string;
  isDisabled?: boolean;
  className?: string;
}

const same = (a: string, b: string) =>
  a.localeCompare(b, undefined, { sensitivity: "accent" }) === 0;

/** Tags people type: Enter or a comma adds one, each has a remove button. See GUIDE.md. */
export function TagField({
  label,
  labelHidden,
  value,
  defaultValue = [],
  onChange,
  description = tagFieldCopy.hint,
  placeholder,
  isDisabled,
  className,
}: TagFieldProps) {
  const { className: root, ...data } = tagFieldAttributes({});
  const [own, setOwn] = useState(defaultValue);
  const [text, setText] = useState("");
  const tags = value ?? own;
  const update = (next: string[]) => {
    setOwn(next);
    onChange?.(next);
  };
  // Adds the typed text as a tag (unless empty or already there) and clears the field.
  const commit = (raw: string) => {
    const tag = raw.trim();
    if (tag && !tags.some((t) => same(t, tag))) update([...tags, tag]);
    setText("");
  };
  return (
    <div {...data} className={cx(root, className)}>
      <TextField
        label={label}
        labelHidden={labelHidden}
        description={description}
        placeholder={placeholder}
        value={text}
        isDisabled={isDisabled}
        onChange={(v) =>
          v.endsWith(",") ? commit(v.slice(0, -1)) : setText(v)
        }
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            commit(text);
          }
        }}
      />
      {tags.length > 0 && (
        <TagGroup
          aria-label={tagFieldCopy.list.replace("{label}", label)}
          removeLabel={tagFieldCopy.remove}
          onRemove={
            isDisabled
              ? undefined
              : (keys) => update(tags.filter((t) => !keys.has(t)))
          }
        >
          {tags.map((t) => (
            <Tag key={t} id={t}>
              {t}
            </Tag>
          ))}
        </TagGroup>
      )}
    </div>
  );
}

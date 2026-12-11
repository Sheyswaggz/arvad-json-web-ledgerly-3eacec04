"use client";
import type { ReactNode, Ref } from "react";
import { DropZone as AriaDropZone, Text, type DropItem, type DropZoneProps as AriaDropZoneProps } from "react-aria-components";
import { UploadIcon } from "../../icons/index.js";
import { cx } from "../../lib/cx.js";
import { Button } from "../button/Button.js";
import { FileTrigger } from "../file-trigger/FileTrigger.js";
import { dropZoneAttributes, dropZoneCopy, dropZoneSlots } from "./variants.js";

export interface DropZoneProps extends Omit<AriaDropZoneProps, "className" | "style" | "children" | "onDrop" | "getDropOperation"> {
  /** Receives the accepted files, whether dropped or picked with the Browse button; never an empty list. */
  onFiles: (files: File[]) => void;
  /** MIME types or extensions accepted ("image/png", ".csv"); other files are refused on drop. */
  acceptedFileTypes?: string[];
  /** Accept more than one file at a time. */
  allowsMultiple?: boolean;
  /** The visible label; default "Drop files here". */
  label?: string;
  /** Which files are accepted and how large they may be. */
  hint?: ReactNode;
  /** The Browse button's text; default "Browse files". */
  browseLabel?: string;
  className?: string;
  ref?: Ref<HTMLDivElement>;
}

const accepts = (types: string[] | undefined, type: string) =>
  !types?.length || types.some((t) => t === type || (t.endsWith("/*") && type.startsWith(t.slice(0, -1))));

async function filesOf(items: DropItem[], types: string[] | undefined, multiple: boolean | undefined): Promise<File[]> {
  const files: File[] = [];
  for (const item of items) if (item.kind === "file" && accepts(types, item.type)) files.push(await item.getFile());
  return multiple ? files : files.slice(0, 1);
}

/** An area to drop files on, with a Browse button that picks the same files from the device. See GUIDE.md. */
export function DropZone({
  onFiles,
  acceptedFileTypes,
  allowsMultiple,
  label = dropZoneCopy.label,
  hint,
  browseLabel = dropZoneCopy.browse,
  isDisabled,
  className,
  ref,
  ...rest
}: DropZoneProps) {
  const { className: root, ...data } = dropZoneAttributes({});
  // Extensions cannot be checked against a drag's MIME types, so a zone that lists only extensions accepts any file on drop.
  const mimeTypes = acceptedFileTypes?.filter((t) => t.includes("/"));
  return (
    <AriaDropZone
      ref={ref}
      {...rest}
      {...data}
      isDisabled={isDisabled}
      className={cx(root, className)}
      // A drag only answers has(type), so a wildcard ("image/*") cannot be checked until the drop; onDrop filters each file.
      getDropOperation={(types) =>
        !mimeTypes?.length || mimeTypes.some((t) => t.endsWith("/*") || types.has(t)) ? "copy" : "cancel"
      }
      onDrop={async (e) => {
        // A drop with no accepted file changes nothing the app holds.
        const files = await filesOf(e.items, mimeTypes, allowsMultiple);
        if (files.length) onFiles(files);
      }}
    >
      <span className={dropZoneSlots.icon} aria-hidden="true">
        <UploadIcon />
      </span>
      <Text slot="label" className={dropZoneSlots.label}>
        {label}
      </Text>
      {hint && <p className={dropZoneSlots.hint}>{hint}</p>}
      <FileTrigger
        acceptedFileTypes={acceptedFileTypes}
        allowsMultiple={allowsMultiple}
        onSelect={(list) => list?.length && onFiles(Array.from(list))}
      >
        <Button isDisabled={isDisabled}>{browseLabel}</Button>
      </FileTrigger>
    </AriaDropZone>
  );
}

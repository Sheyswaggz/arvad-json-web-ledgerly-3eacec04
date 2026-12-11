"use client";
import type { Ref } from "react";
import { useLocale } from "react-aria-components";
import { ErrorCircleIcon, FileIcon, FileTextIcon, ImageIcon, TrashIcon } from "../../icons/index.js";
import { cx } from "../../lib/cx.js";
import { IconButton } from "../icon-button/IconButton.js";
import { Link } from "../link/Link.js";
import { ProgressBar } from "../progress-bar/ProgressBar.js";
import { Skeleton } from "../skeleton/Skeleton.js";
import { fileCardAttributes, fileCardCopy, fileCardSlots as slots } from "./variants.js";

export interface FileCardProps {
  /** The file's name, as people know it ("March receipt.pdf"). */
  name: string;
  /** Its MIME type; picks the icon. */
  type?: string;
  /** Its size in bytes, shown in the reader's locale ("2.4 MB"). */
  size?: number;
  /** Where the file opens; the name becomes a link. */
  href?: string;
  /** ready (default), uploading (with progress) or failed (with the reason). */
  status?: "ready" | "uploading" | "failed";
  /** Upload progress, 0 to 100, while uploading; omit for an indeterminate bar. */
  progress?: number;
  /** Why the upload failed, in words; shown under the name. */
  error?: string;
  /** Adds a remove button named after the file. */
  onRemove?: () => void;
  /** loading shows placeholders for the icon, the size and, when the name is empty, the name. */
  state?: "ready" | "loading";
  /** What screen readers hear while loading. Default "Loading file". */
  loadingLabel?: string;
  className?: string;
  ref?: Ref<HTMLDivElement>;
}

const fill = (template: string, name: string) => template.replace("{name}", name);

/** Bytes in the largest unit that keeps the number at or above 1, in the reader's locale. */
function formatSize(bytes: number, locale: string): string {
  const units = ["byte", "kilobyte", "megabyte", "gigabyte"] as const;
  let value = bytes;
  let unit = 0;
  while (value >= 1000 && unit < units.length - 1) {
    value /= 1000;
    unit += 1;
  }
  return new Intl.NumberFormat(locale, { style: "unit", unit: units[unit], unitDisplay: "short", maximumFractionDigits: unit ? 1 : 0 }).format(value);
}

function TypeIcon({ type }: { type?: string }) {
  if (type?.startsWith("image/")) return <ImageIcon />;
  if (type?.startsWith("text/") || type === "application/pdf") return <FileTextIcon />;
  return <FileIcon />;
}

/** One file: its type icon, name, size and upload state, with an optional remove action. See GUIDE.md. */
export function FileCard({ name, type, size, href, status = "ready", progress, error, onRemove, state = "ready", loadingLabel = fileCardCopy.loading, className, ref }: FileCardProps) {
  const { locale } = useLocale();
  const { className: root, ...data } = fileCardAttributes({});
  const failed = status === "failed";
  if (state === "loading")
    return (
      <div ref={ref} {...data} aria-busy="true" className={cx(root, className)}>
        <span className="ds-visually-hidden">{loadingLabel}</span>
        <span className={slots.icon}>
          <Skeleton shape="fill" />
        </span>
        <div className={slots.body}>
          {name ? <p className={slots.name}>{name}</p> : <Skeleton lines={1} role="label.lg" width="long" />}
          <Skeleton lines={1} role="body.sm" width="short" />
        </div>
      </div>
    );
  return (
    <div ref={ref} {...data} className={cx(root, className)}>
      <span className={slots.icon} aria-hidden="true">
        {failed ? <ErrorCircleIcon /> : <TypeIcon type={type} />}
      </span>
      <div className={slots.body}>
        <p className={slots.name}>{href && !failed ? <Link href={href}>{name}</Link> : name}</p>
        {size !== undefined && <p className={slots.meta}>{formatSize(size, locale)}</p>}
        {status === "uploading" && (
          <span className={slots.progress}>
            <ProgressBar aria-label={fill(fileCardCopy.uploading, name)} value={progress} isIndeterminate={progress === undefined} size="sm" />
          </span>
        )}
        {failed && <p className={slots.error}>{error ?? fileCardCopy.failed}</p>}
      </div>
      {onRemove && (
        <span className={slots.actions}>
          <IconButton label={fill(fileCardCopy.remove, name)} onPress={onRemove}>
            <TrashIcon />
          </IconButton>
        </span>
      )}
    </div>
  );
}

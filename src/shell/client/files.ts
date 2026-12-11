import { currentWorkspace } from "./rpc";

/** A file as the server stored it: what a record's file field holds. */
export interface StoredFile {
  key: string;
  name: string;
  type: string;
  size: number;
  /** Displayed width of an image, read on upload; null for any other file. */
  width?: number | null;
  /** Displayed height of an image, read on upload; null for any other file. */
  height?: number | null;
}

/** Why an upload was refused, by the server's reason. */
export class UploadRefused extends Error {}

/**
 * Uploads a file for a record's file field (`<module>.<entity>.<field>`) into the current workspace. The server
 * checks the bytes against the field; the result is the value to put in the field.
 */
export async function uploadFile(field: string, file: File): Promise<StoredFile> {
  const form = new FormData();
  form.set("file", file);
  const ws = currentWorkspace.get();
  const res = await fetch(`/api/shell/files?field=${encodeURIComponent(field)}`, {
    method: "POST",
    headers: ws ? { "x-app-workspace": ws } : {},
    body: form,
  });
  if (!res.ok)
    throw new UploadRefused(
      ((await res.json().catch(() => ({}))) as { error?: string }).error ?? `status ${res.status}`,
    );
  return (await res.json()) as StoredFile;
}

/** Where a stored file opens. */
export const fileHref = (key: string) => `/api/shell/files/${key}`;

/** A file an action stored on the server (its `File` output): a stored file and where it downloads. */
export interface ServerFile extends StoredFile {
  /** The download, served to members who hold the permission the action named. */
  href: string;
}

/** Starts the download of a file an action returned, under the name the server stored. */
export function downloadFile(file: Pick<ServerFile, "href" | "name">): void {
  const a = document.createElement("a");
  a.href = file.href;
  a.download = file.name;
  a.click();
}

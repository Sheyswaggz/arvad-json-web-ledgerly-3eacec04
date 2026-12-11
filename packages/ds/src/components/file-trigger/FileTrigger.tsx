"use client";
import { FileTrigger as AriaFileTrigger, type FileTriggerProps as AriaFileTriggerProps } from "react-aria-components";

export type FileTriggerProps = AriaFileTriggerProps;

/**
 * Opens the device's file picker (or camera) from the pressable element it wraps, usually a Button, and
 * passes the chosen files to onSelect. It draws nothing itself: the wrapped element is the control people
 * see and reach by keyboard. See GUIDE.md.
 */
export function FileTrigger(props: FileTriggerProps) {
  return <AriaFileTrigger {...props} />;
}

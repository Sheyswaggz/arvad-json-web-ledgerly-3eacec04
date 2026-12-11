import type { HTMLAttributes, ReactNode, Ref } from "react";
import { cx } from "../../lib/cx.js";
import { CheckIcon } from "../../icons/index.js";
import { stepperAttributes, stepperSlots, type StepperVariantProps } from "./variants.js";

export interface StepperStep {
  label: ReactNode;
  description?: ReactNode;
}

export interface StepperProps extends Omit<HTMLAttributes<HTMLOListElement>, "className" | "style" | "children">, Pick<StepperVariantProps, "orientation"> {
  steps: StepperStep[];
  /** The index of the current step; earlier steps are complete. Pass steps.length when all are done. */
  current: number;
  /** Words read before each step's label. */
  statusLabels?: { complete: string; current: string; upcoming: string };
  className?: string;
  ref?: Ref<HTMLOListElement>;
}

/** The steps of a flow and where the user is. Name it with aria-label. Server-safe. */
export function Stepper({
  steps,
  current,
  orientation,
  statusLabels = { complete: "Completed", current: "Current step", upcoming: "Not started" },
  className,
  ref,
  ...rest
}: StepperProps) {
  const { className: root, ...data } = stepperAttributes({ orientation });
  return (
    <ol ref={ref} {...rest} {...data} className={cx(root, className)}>
      {steps.map((s, i) => {
        const status = i < current ? "complete" : i === current ? "current" : "upcoming";
        return (
          <li key={i} className={stepperSlots.step} aria-current={status === "current" ? "step" : undefined}>
            <span
              className={cx(stepperSlots.indicator, status === "current" && stepperSlots.indicatorCurrent, status === "complete" && stepperSlots.indicatorComplete)}
              aria-hidden="true"
            >
              {status === "complete" ? <CheckIcon /> : i + 1}
            </span>
            {i < steps.length - 1 && <span className={cx(stepperSlots.connector, status === "complete" && stepperSlots.connectorComplete)} aria-hidden="true" />}
            <span className={stepperSlots.text}>
              <span className={cx(stepperSlots.label, status === "upcoming" && stepperSlots.labelUpcoming, status === "current" && stepperSlots.labelCurrent)}>
                <span className="ds-visually-hidden">{`${statusLabels[status]}: `}</span>
                {s.label}
              </span>
              {s.description && <span className={stepperSlots.description}>{s.description}</span>}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

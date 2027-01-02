"use client";

import { useEffect } from "react";
import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "motion/react";
import { formatDurationLabel } from "@/lib/time";

export type CounterFormat = "number" | "duration";

function formatValue(n: number, format: CounterFormat): string {
  const rounded = Math.round(n);
  return format === "duration" ? formatDurationLabel(rounded) : String(rounded);
}

export function Counter({
  value,
  format,
  duration = 0.75,
}: {
  value: number;
  format: CounterFormat;
  duration?: number;
}) {
  const reduce = useReducedMotion();
  const count = useMotionValue(reduce ? value : 0);
  const display = useTransform(count, (latest) => formatValue(latest, format));

  useEffect(() => {
    const controls = animate(count, value, {
      duration: reduce ? 0 : duration,
      ease: "easeOut",
    });
    return () => controls.stop();
  }, [value, reduce, duration, count]);

  return <motion.span aria-label={formatValue(value, format)}>{display}</motion.span>;
}

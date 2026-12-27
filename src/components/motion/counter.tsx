"use client";

import { useEffect } from "react";
import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "motion/react";

export function Counter({
  value,
  format,
  duration = 0.75,
}: {
  value: number;
  format: (n: number) => string;
  duration?: number;
}) {
  const reduce = useReducedMotion();
  const count = useMotionValue(reduce ? value : 0);
  const display = useTransform(count, (latest) => format(latest));

  useEffect(() => {
    const controls = animate(count, value, {
      duration: reduce ? 0 : duration,
      ease: "easeOut",
    });
    return () => controls.stop();
  }, [value, reduce, duration, count]);

  return <motion.span aria-label={format(value)}>{display}</motion.span>;
}

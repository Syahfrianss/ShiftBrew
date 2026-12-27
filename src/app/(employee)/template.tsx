import type { ReactNode } from "react";
import { PageTransition } from "@/components/motion/page-transition";

export default function EmployeeTemplate({ children }: { children: ReactNode }) {
  return <PageTransition>{children}</PageTransition>;
}

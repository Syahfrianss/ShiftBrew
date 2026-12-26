import { requireRole } from "@/lib/auth";
import { listOutlets } from "@/features/outlets/queries";
import { OutletsClient } from "./outlets-client";

export const instant = false;

export default async function OutletsPage() {
  await requireRole("manager");
  const outlets = await listOutlets();

  return <OutletsClient initialOutlets={outlets} />;
}

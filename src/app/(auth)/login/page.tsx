import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { LoginForm } from "./login-form";

export const instant = false;

export default async function LoginPage() {
  const user = await getCurrentUser();

  if (user) {
    redirect(user.role === "manager" ? "/dashboard" : "/home");
  }

  return <LoginForm />;
}

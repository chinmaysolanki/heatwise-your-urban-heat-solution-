import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AuthForm } from "@/components/auth/AuthForm";
import { googleEnabled } from "@/lib/auth";
import { getUser } from "@/lib/session";

export const metadata: Metadata = { title: "Create account" };

export default async function Page() {
  const user = await getUser();
  if (user) redirect(user.role === "installer" ? "/installer" : "/dashboard");
  return (
    <Suspense>
      <AuthForm mode="sign-up" googleEnabled={googleEnabled} />
    </Suspense>
  );
}

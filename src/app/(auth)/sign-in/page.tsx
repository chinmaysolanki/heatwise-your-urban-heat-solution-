import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AuthForm } from "@/components/auth/AuthForm";
import { googleEnabled } from "@/lib/auth";
import { getUser } from "@/lib/session";

export const metadata: Metadata = { title: "Sign in" };

export default async function Page() {
  const user = await getUser();
  if (user) redirect(user.role === "installer" ? "/installer" : "/dashboard");
  return (
    <Suspense>
      <AuthForm mode="sign-in" googleEnabled={googleEnabled} />
    </Suspense>
  );
}

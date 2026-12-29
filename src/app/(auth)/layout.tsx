import Link from "next/link";
import { Logo } from "@/components/Logo";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center gap-8 px-5 py-12">
      <Link href="/" aria-label="HeatWise home">
        <Logo />
      </Link>
      {children}
    </main>
  );
}

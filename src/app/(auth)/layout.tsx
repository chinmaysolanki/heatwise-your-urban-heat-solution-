import Link from "next/link";
import { Logo } from "@/components/Logo";
import { ThermalTwin } from "@/components/marketing/ThermalTwin";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
      <main className="mx-auto flex w-full max-w-sm flex-col justify-center gap-8 px-5 py-12">
        <Link href="/" aria-label="HeatWise home">
          <Logo />
        </Link>
        {children}
      </main>
      <aside className="hidden flex-col justify-center bg-surface px-12 py-12 lg:flex" aria-label="Try the heat model">
        <div className="mx-auto w-full max-w-2xl">
          <ThermalTwin />
        </div>
      </aside>
    </div>
  );
}

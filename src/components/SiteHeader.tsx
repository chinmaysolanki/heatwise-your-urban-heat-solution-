import Link from "next/link";
import { Logo } from "@/components/Logo";
import { ButtonLink } from "@/components/ui/Button";
import { getUser } from "@/lib/session";
import { SignOutButton } from "@/components/SignOutButton";

export async function SiteHeader() {
  const user = await getUser();
  const home = user?.role === "installer" ? "/installer" : "/dashboard";
  return (
    <header className="no-print sticky top-0 z-30 bg-night/85 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-5">
        <Link href={user ? home : "/"} aria-label="HeatWise home">
          <Logo />
        </Link>
        <nav className="flex items-center gap-1 text-sm">
          <Link href="/method" className="hidden rounded-md px-3 py-2 text-muted hover:text-ink sm:block">
            How we estimate
          </Link>
          {user ? (
            <>
              <Link href={home} className="rounded-md px-3 py-2 text-muted hover:text-ink">
                {user.role === "installer" ? "Requests" : "Projects"}
              </Link>
              <SignOutButton />
            </>
          ) : (
            <>
              <Link href="/sign-in" className="rounded-md px-3 py-2 text-muted hover:text-ink">
                Sign in
              </Link>
              <ButtonLink href="/sign-up" className="ml-1">
                Plan my space
              </ButtonLink>
            </>
          )}
        </nav>
      </div>
      <div className="thermal-rule" aria-hidden />
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="no-print mt-24 border-t border-line/60">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-5 py-10 text-sm text-faint sm:flex-row sm:justify-between">
        <p>HeatWise. Climate data from Open-Meteo. Pet-safety from the ASPCA plant list.</p>
        <p className="flex gap-5">
          <Link href="/method" className="hover:text-ink">
            How we estimate
          </Link>
          <a href="https://github.com/chinmaysolanki" className="hover:text-ink">
            Source
          </a>
        </p>
      </div>
    </footer>
  );
}

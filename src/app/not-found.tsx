import { ButtonLink } from "@/components/ui/Button";
import { Logo } from "@/components/Logo";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-5 px-5">
      <Logo />
      <h1 className="text-3xl">This page does not exist</h1>
      <p className="text-muted">The link may be old, or the plan was deleted or is no longer shared.</p>
      <ButtonLink href="/" className="w-fit">
        Go to the home page
      </ButtonLink>
    </main>
  );
}

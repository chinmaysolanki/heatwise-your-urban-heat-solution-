import Link from "next/link";
import clsx from "clsx";
import type { ComponentProps } from "react";

type Variant = "primary" | "secondary" | "ghost" | "danger";

const styles: Record<Variant, string> = {
  primary: "bg-hot text-night hover:bg-white disabled:bg-line disabled:text-faint",
  secondary: "border border-line-strong text-ink hover:border-muted hover:bg-raised disabled:text-faint",
  ghost: "text-muted hover:text-ink hover:bg-raised",
  danger: "border border-danger/50 text-danger hover:bg-danger/10",
};

const base =
  "inline-flex items-center justify-center gap-2 rounded-[3px] px-4 h-10 text-sm font-semibold transition-colors disabled:cursor-not-allowed whitespace-nowrap";

export function Button({
  variant = "primary",
  className,
  ...props
}: ComponentProps<"button"> & { variant?: Variant }) {
  return <button className={clsx(base, styles[variant], className)} {...props} />;
}

export function ButtonLink({
  variant = "primary",
  className,
  ...props
}: ComponentProps<typeof Link> & { variant?: Variant }) {
  return <Link className={clsx(base, styles[variant], className)} {...props} />;
}

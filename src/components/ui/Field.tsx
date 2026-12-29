import clsx from "clsx";
import type { ComponentProps, ReactNode } from "react";

export function Field({
  label,
  hint,
  error,
  children,
  htmlFor,
}: {
  label: string;
  hint?: ReactNode;
  error?: string;
  htmlFor?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={htmlFor} className="text-sm font-medium text-ink">
        {label}
      </label>
      {children}
      {error ? (
        <p className="text-sm text-danger" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="text-sm text-muted">{hint}</p>
      ) : null}
    </div>
  );
}

export const inputClass =
  "h-11 w-full rounded-[3px] border border-line bg-surface px-3 text-ink placeholder:text-faint hover:border-line-strong focus:border-cool focus:outline-none aria-[invalid=true]:border-danger";

export function Input({ className, ...props }: ComponentProps<"input">) {
  return <input className={clsx(inputClass, className)} {...props} />;
}

export function Choice({
  checked,
  onChange,
  title,
  detail,
  name,
  type = "radio",
}: {
  checked: boolean;
  onChange: () => void;
  title: string;
  detail?: string;
  name: string;
  type?: "radio" | "checkbox";
}) {
  return (
    <label
      className={clsx(
        "flex cursor-pointer gap-3 rounded-[3px] border px-3.5 py-3 transition-colors",
        checked ? "border-cool bg-cool/10" : "border-line hover:border-line-strong",
      )}
    >
      <input type={type} name={name} checked={checked} onChange={onChange} className="mt-1 self-start accent-cool" />
      <span className="flex flex-col">
        <span className="text-sm font-medium">{title}</span>
        {detail ? <span className="text-sm text-muted">{detail}</span> : null}
      </span>
    </label>
  );
}

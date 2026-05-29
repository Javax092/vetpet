"use client";

import type { ButtonHTMLAttributes, ReactNode } from "react";
import { useFormStatus } from "react-dom";

import { cn } from "@/lib/utils";

export function ConfirmSubmitButton({
  children,
  confirmMessage,
  pendingLabel = "Processando...",
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  children: ReactNode;
  confirmMessage: string;
  pendingLabel?: string;
}) {
  const { pending } = useFormStatus();

  return (
    <button
      {...props}
      type={props.type ?? "submit"}
      disabled={pending || props.disabled}
      onClick={(event) => {
        if (!window.confirm(confirmMessage)) {
          event.preventDefault();
        }
      }}
      className={cn("text-xs font-semibold text-rose-600 disabled:opacity-60", className)}
    >
      {pending ? pendingLabel : children}
    </button>
  );
}

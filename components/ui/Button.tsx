"use client";

import React from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";

export type ButtonVariant = "primary" | "secondary" | "soft" | "ghost" | "danger";
export type ButtonSize = "sm" | "md" | "lg";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  loading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    "bg-utama text-white hover:bg-utama-gelap active:bg-utama-gelap disabled:bg-utama/50",
  secondary:
    "bg-permukaan text-utama border border-utama hover:bg-utama-muda/45 active:bg-utama-muda/70 disabled:opacity-50",
  soft:
    "bg-utama-muda text-utama hover:bg-utama-muda/80 active:bg-utama-muda disabled:opacity-50",
  ghost:
    "bg-transparent text-teks hover:bg-utama-muda/40 active:bg-utama-muda/60 disabled:opacity-50",
  danger:
    "bg-bahaya text-white hover:opacity-90 active:opacity-85 disabled:opacity-50",
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: "min-h-[44px] px-4 py-2 text-sm rounded-lg",
  md: "min-h-[48px] px-5 py-3 text-base rounded-lg",
  lg: "min-h-[52px] px-6 py-3.5 text-base rounded-xl",
};

function kelasTombol(variant: ButtonVariant, size: ButtonSize, fullWidth: boolean, className: string) {
  return [
    "inline-flex items-center justify-center gap-2 font-semibold transition-all duration-150 cursor-pointer disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-utama",
    variantClasses[variant],
    sizeClasses[size],
    fullWidth ? "w-full" : "",
    className,
  ].filter(Boolean).join(" ");
}

export function Button({
  variant = "primary",
  size = "md",
  fullWidth = false,
  loading = false,
  leftIcon,
  rightIcon,
  disabled,
  className = "",
  children,
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={kelasTombol(variant, size, fullWidth, className)}
      {...props}
    >
      {loading ? (
        <Loader2 className="h-5 w-5 animate-spin shrink-0" aria-hidden="true" />
      ) : (
        leftIcon && <span className="shrink-0">{leftIcon}</span>
      )}
      <span>{children}</span>
      {!loading && rightIcon && <span className="shrink-0">{rightIcon}</span>}
    </button>
  );
}

type ButtonLinkProps = React.ComponentProps<typeof Link> &
  Pick<ButtonProps, "variant" | "size" | "fullWidth" | "leftIcon" | "rightIcon">;

export function ButtonLink({
  variant = "primary",
  size = "md",
  fullWidth = false,
  leftIcon,
  rightIcon,
  className = "",
  children,
  ...props
}: ButtonLinkProps) {
  return (
    <Link {...props} className={kelasTombol(variant, size, fullWidth, className)}>
      {leftIcon && <span className="shrink-0">{leftIcon}</span>}
      <span>{children}</span>
      {rightIcon && <span className="shrink-0">{rightIcon}</span>}
    </Link>
  );
}

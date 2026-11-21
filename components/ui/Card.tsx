import React from "react";

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  highlighted?: boolean;
  interactive?: boolean;
  padding?: "none" | "sm" | "md" | "lg";
}

const paddingClasses = {
  none: "",
  sm: "p-3",
  md: "p-4",
  lg: "p-5",
};

export function Card({
  highlighted = false,
  interactive = false,
  padding = "md",
  className = "",
  children,
  ...props
}: CardProps) {
  return (
    <div
      className={[
        "rounded-xl transition-colors duration-150",
        highlighted
          ? "bg-utama-muda/55 border border-utama"
          : "bg-permukaan border border-garis",
        interactive
          ? "cursor-pointer hover:border-utama/60 active:bg-latar/60"
          : "",
        paddingClasses[padding],
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      {...props}
    >
      {children}
    </div>
  );
}

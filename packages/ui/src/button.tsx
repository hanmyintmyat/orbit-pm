import type { ButtonHTMLAttributes, PropsWithChildren } from "react";

export function Button({
  children,
  style,
  ...props
}: PropsWithChildren<ButtonHTMLAttributes<HTMLButtonElement>>) {
  return (
    <button
      {...props}
      style={{
        border: 0,
        borderRadius: 8,
        padding: "12px 16px",
        background: "#d85c38",
        color: "#fff",
        fontWeight: 600,
        ...style,
      }}
    >
      {children}
    </button>
  );
}

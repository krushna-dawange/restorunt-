import { type ButtonHTMLAttributes, type ReactNode } from "react";

type Variant = "primary" | "coral" | "sage" | "ghost" | "danger" | "outline";
type Size = "sm" | "md" | "lg";

const variants: Record<Variant, string> = {
  primary: "bg-plum-600 text-white hover:bg-plum-500 active:bg-plum-700",
  coral: "bg-coral-500 text-white hover:bg-coral-600 active:bg-coral-600",
  sage: "bg-sage-500 text-white hover:bg-sage-600",
  ghost: "bg-transparent text-charcoal-800 hover:bg-ivory-100",
  danger: "bg-red-600 text-white hover:bg-red-500",
  outline: "border border-ivory-200 bg-white text-charcoal-800 hover:bg-ivory-100",
};

const sizes: Record<Size, string> = {
  sm: "px-3 py-1.5 text-sm",
  md: "px-4 py-2 text-sm",
  lg: "px-6 py-3 text-base",
};

export function Button({
  variant = "primary",
  size = "md",
  className = "",
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  size?: Size;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      className={`inline-flex items-center justify-center gap-2 rounded-lg font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-plum-400 focus:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-50 ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

export function PrimaryButton(props: Parameters<typeof Button>[0]) {
  return <Button variant="primary" {...props} />;
}

export function CoralButton(props: Parameters<typeof Button>[0]) {
  return <Button variant="coral" {...props} />;
}

export function GhostButton(props: Parameters<typeof Button>[0]) {
  return <Button variant="ghost" {...props} />;
}

export function OutlineButton(props: Parameters<typeof Button>[0]) {
  return <Button variant="outline" {...props} />;
}

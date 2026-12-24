import { type ReactNode, type HTMLAttributes } from "react";

export function Card({ className = "", children, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={`rounded-2xl border border-ivory-200 bg-white shadow-card ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}

export function EmptyState({
  title,
  body,
  action,
}: {
  title: string;
  body?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-ivory-200 bg-white px-6 py-14 text-center">
      <div className="h-2 w-2 rounded-full bg-plum-300" aria-hidden />
      <h3 className="mt-4 text-lg font-semibold text-charcoal-800">{title}</h3>
      {body ? <p className="mt-2 max-w-md text-sm leading-relaxed text-charcoal-700">{body}</p> : null}
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}

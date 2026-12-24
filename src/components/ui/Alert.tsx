import { type ReactNode } from "react";

type Tone = "error" | "success" | "info" | "warning";

const tones: Record<Tone, { box: string; icon: string }> = {
  error: { box: "border-red-200 bg-red-50 text-red-800", icon: "!" },
  success: { box: "border-sage-500/30 bg-sage-500/10 text-sage-600", icon: "✓" },
  info: { box: "border-infoblue-500/30 bg-infoblue-500/10 text-infoblue-500", icon: "i" },
  warning: { box: "border-ambermark-500/30 bg-ambermark-500/10 text-ambermark-600", icon: "!" },
};

export function Alert({ tone = "info", title, children }: { tone?: Tone; title?: string; children: ReactNode }) {
  const t = tones[tone];
  return (
    <div role="alert" className={`rounded-lg border px-4 py-3 text-sm ${t.box}`}>
      {title ? <p className="font-semibold">{title}</p> : null}
      <div className="mt-1">{children}</div>
    </div>
  );
}

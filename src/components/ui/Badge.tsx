import { type ReactNode } from "react";

type Tone = "plum" | "coral" | "sage" | "amber" | "neutral" | "blue";

const tones: Record<Tone, string> = {
  plum: "bg-plum-50 text-plum-700 border-plum-200",
  coral: "bg-coral-500/10 text-coral-600 border-coral-500/30",
  sage: "bg-sage-500/10 text-sage-600 border-sage-500/30",
  amber: "bg-ambermark-500/10 text-ambermark-600 border-ambermark-500/30",
  neutral: "bg-ivory-100 text-charcoal-700 border-ivory-200",
  blue: "bg-infoblue-500/10 text-infoblue-500 border-infoblue-500/30",
};

export function Badge({ tone = "neutral", children }: { tone?: Tone; children: ReactNode }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${tones[tone]}`}>
      {children}
    </span>
  );
}

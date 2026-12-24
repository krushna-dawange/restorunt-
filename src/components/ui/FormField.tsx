import { type ReactNode } from "react";

export function Label({ htmlFor, children }: { htmlFor: string; children: ReactNode }) {
  return (
    <label htmlFor={htmlFor} className="mb-1.5 block text-sm font-medium text-charcoal-800">
      {children}
    </label>
  );
}

const inputBase =
  "block w-full rounded-lg border border-ivory-200 bg-white px-3 py-2 text-sm text-charcoal-900 placeholder:text-charcoal-700/50 focus:border-plum-400 focus:outline-none focus:ring-2 focus:ring-plum-200";

export function TextInput({
  id,
  error,
  label,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & { id: string; label: string; error?: string }) {
  return (
    <div className="space-y-1">
      <Label htmlFor={id}>{label}</Label>
      <input id={id} aria-invalid={Boolean(error)} className={inputBase} {...props} />
      {error ? <p className="text-xs text-red-600">{error}</p> : null}
    </div>
  );
}

export function TextArea({
  id,
  error,
  label,
  rows = 3,
  ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement> & { id: string; label: string; error?: string }) {
  return (
    <div className="space-y-1">
      <Label htmlFor={id}>{label}</Label>
      <textarea id={id} rows={rows} aria-invalid={Boolean(error)} className={inputBase} {...props} />
      {error ? <p className="text-xs text-red-600">{error}</p> : null}
    </div>
  );
}

export function SelectInput({
  id,
  error,
  label,
  children,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement> & { id: string; label: string; error?: string; children: ReactNode }) {
  return (
    <div className="space-y-1">
      <Label htmlFor={id}>{label}</Label>
      <select id={id} aria-invalid={Boolean(error)} className={`${inputBase} appearance-none`} {...props}>
        {children}
      </select>
      {error ? <p className="text-xs text-red-600">{error}</p> : null}
    </div>
  );
}

import Link from "next/link";
import { type ReactNode } from "react";

export function AuthLayout({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <main className="grid min-h-screen lg:grid-cols-2">
      <section className="flex flex-col justify-center bg-charcoal-900 px-8 py-10 text-ivory-100">
        <Link href="/" className="inline-flex items-center gap-2">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-plum-600 text-xl font-bold text-white">R</div>
          <span className="text-xl font-bold tracking-tight">restorunt</span>
        </Link>
        <div className="mt-10 max-w-sm">
          <h1 className="text-3xl font-bold leading-tight text-white">Hospitality OS</h1>
          <p className="mt-3 text-sm leading-relaxed text-ivory-200/80">
            Restaurants, hotels and cafes — designed for operators. POS, kitchen, QR ordering and
            front desk, in one system.
          </p>
        </div>
      </section>
      <section className="flex flex-col justify-center bg-ivory-50 px-8 py-10 sm:px-12">
        <div className="mx-auto w-full max-w-md">
          <h2 className="text-2xl font-bold tracking-tight text-charcoal-900">{title}</h2>
          <p className="mt-1 text-sm text-charcoal-700">{subtitle}</p>
          <div className="mt-6">{children}</div>
          {footer ? <div className="mt-6 border-t border-ivory-200 pt-4 text-sm text-charcoal-700">{footer}</div> : null}
        </div>
      </section>
    </main>
  );
}

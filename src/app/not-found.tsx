import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-ivory-50 px-6 text-center">
      <p className="font-display text-7xl font-bold text-charcoal-900">404</p>
      <p className="mt-2 text-charcoal-700">This page does not exist.</p>
      <Link href="/" className="mt-6 rounded-lg bg-plum-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-plum-700">
        Back home
      </Link>
    </main>
  );
}

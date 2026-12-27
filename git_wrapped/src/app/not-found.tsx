import Link from "next/link";

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center px-6 text-center">
      <div>
        <h1 className="num text-6xl">Lost the thread.</h1>
        <p className="mt-4 text-white/70">That username or year doesn&apos;t look right.</p>
        <Link href="/" className="mt-8 inline-block rounded-2xl bg-brand px-6 py-3 font-bold text-ink">Back home</Link>
      </div>
    </main>
  );
}

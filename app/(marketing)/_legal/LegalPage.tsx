import Link from "next/link";

export const CONTACT = "contact@spinegrid.click";

interface Props {
  title: string;
  updated: string;
  children: React.ReactNode;
}

export default function LegalPage({ title, updated, children }: Props) {
  return (
    <main className="mx-auto min-h-dvh max-w-2xl px-6 py-14 [&_h2]:mt-10 [&_h2]:text-xl [&_h2]:font-semibold [&_li]:mt-2 [&_p]:mt-3 [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:pl-5">
      <Link href="/" className="text-accent underline underline-offset-4">Back to Memo</Link>
      <h1 className="mt-6 text-4xl font-semibold tracking-tight">{title}</h1>
      <p className="text-muted">Last updated {updated}. Memo is a project by SpineGrid.</p>
      {children}
      <footer className="mt-14 flex gap-6 border-t border-line pt-6">
        <Link href="/privacy" className="text-accent underline underline-offset-4">Privacy policy</Link>
        <Link href="/tos" className="text-accent underline underline-offset-4">Terms of service</Link>
      </footer>
    </main>
  );
}

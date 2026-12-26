import { ChevronLeft } from "lucide-react";
import Link from "next/link";

interface Props {
  /** Left out when the page shows its own large title. */
  title?: string;
  back?: { href: string; label: string };
  children?: React.ReactNode;
}

export default function PageHeader({ title, back, children }: Props) {
  return (
    <header className="sticky top-0 z-20 flex h-[var(--header)] items-center gap-2 bg-bg/90 px-4 backdrop-blur-xl md:px-8">
      {back && (
        <Link href={back.href} className="-ml-2 inline-flex min-h-11 items-center gap-1 rounded-full pr-4 pl-2 font-medium text-muted hover:bg-raised hover:text-ink">
          <ChevronLeft size={20} /> {back.label}
        </Link>
      )}
      {title && <h1 className="min-w-0 truncate text-[28px] font-semibold tracking-[-0.035em] md:text-[32px]">{title}</h1>}
      <div className="ml-auto flex items-center gap-2">{children}</div>
    </header>
  );
}

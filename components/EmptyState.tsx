import type { LucideIcon } from "lucide-react";
import PrintStack from "./PrintStack";

interface Props {
  icon: LucideIcon;
  title: string;
  text: string;
  children?: React.ReactNode;
}

export default function EmptyState({ icon, title, text, children }: Props) {
  return (
    <div className="group mx-auto flex max-w-sm flex-col items-center px-6 py-14 text-center md:py-20">
      <div className="w-44"><PrintStack pictures={[]} icon={icon} /></div>
      <h2 className="mt-5 text-2xl font-semibold tracking-tight">{title}</h2>
      <p className="mt-2 text-balance text-muted">{text}</p>
      {children && <div className="mt-6">{children}</div>}
    </div>
  );
}

import { ImagePlus, type LucideIcon } from "lucide-react";
import type { Picture } from "@/lib/types";
import Thumbnail from "./Thumbnail";

// The same photo prints as the landing page. Back prints fan out on hover of
// the nearest .group.
const BACK = [
  "-rotate-8 -translate-x-[7%] group-hover:-rotate-12 group-hover:-translate-x-[12%]",
  "rotate-7 translate-x-[7%] group-hover:rotate-11 group-hover:translate-x-[12%]",
];

export default function PrintStack({ pictures, icon: Icon = ImagePlus }: { pictures: Picture[]; icon?: LucideIcon }) {
  const [front, ...rest] = pictures;
  return (
    <span aria-hidden className="relative block aspect-square p-[11%]">
      {BACK.map((pose, i) => (!front || rest[i]) && (
        <span key={pose} className={`print absolute inset-[11%] ${pose}`}>
          <span className="print-photo">{rest[i] && <Thumbnail item={rest[i]} />}</span>
        </span>
      ))}
      <span className="print relative block size-full group-hover:-translate-y-[2%]">
        <span className="print-photo">
          {front ? (
            <Thumbnail item={front} />
          ) : (
            <span className="grid size-full place-items-center text-muted"><Icon size={30} strokeWidth={1.6} /></span>
          )}
        </span>
      </span>
    </span>
  );
}

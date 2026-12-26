"use client";

import { UserButton } from "@clerk/nextjs";
import { FolderClosed, Heart, Images, Settings, Trash2, Upload } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import logo from "@/app/icon.png";
import AccountCard from "./AccountCard";
import { DialogProvider, useDialogs } from "./Dialogs";
import { ServiceWorkerProvider } from "./ServiceWorker";
import { UploadProvider, useUpload } from "./Uploads";

const MAIN = [
  { href: "/photos", label: "Photos", icon: Images },
  { href: "/albums", label: "Albums", icon: FolderClosed },
  { href: "/favourites", label: "Favourites", icon: Heart },
];
const EXTRA = [
  { href: "/trash", label: "Trash", icon: Trash2 },
  { href: "/settings", label: "Settings", icon: Settings },
];

export default function GalleryShell({ children }: { children: React.ReactNode }) {
  return (
    <ServiceWorkerProvider>
      <DialogProvider>
        <UploadProvider>
          <Frame>{children}</Frame>
        </UploadProvider>
      </DialogProvider>
    </ServiceWorkerProvider>
  );
}

function Frame({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const upload = useUpload();
  const { notify } = useDialogs();
  const input = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  // Uploading while an album is open adds to that album.
  const albumId = path.match(/^\/albums\/([^/]+)/)?.[1] ?? null;

  const addRef = useRef((files: FileList) => void files);
  useEffect(() => {
    addRef.current = (files) => {
      const skipped = upload(files, albumId);
      if (skipped) notify(`${skipped} skipped. Only photos and videos can be uploaded.`);
    };
  });

  useEffect(() => {
    let depth = 0;
    const isFiles = (e: DragEvent) => e.dataTransfer?.types.includes("Files");
    const enter = (e: DragEvent) => {
      if (!isFiles(e)) return;
      depth++;
      setDragging(true);
    };
    const leave = (e: DragEvent) => {
      if (isFiles(e) && --depth <= 0) setDragging(false);
    };
    const over = (e: DragEvent) => isFiles(e) && e.preventDefault();
    const drop = (e: DragEvent) => {
      if (!isFiles(e)) return;
      e.preventDefault();
      depth = 0;
      setDragging(false);
      if (e.dataTransfer?.files.length) addRef.current(e.dataTransfer.files);
    };
    window.addEventListener("dragenter", enter);
    window.addEventListener("dragleave", leave);
    window.addEventListener("dragover", over);
    window.addEventListener("drop", drop);
    return () => {
      window.removeEventListener("dragenter", enter);
      window.removeEventListener("dragleave", leave);
      window.removeEventListener("dragover", over);
      window.removeEventListener("drop", drop);
    };
  }, []);

  const current = (href: string) => (path === href || path.startsWith(`${href}/`) ? "page" : undefined);
  const brand = (
    <Link href="/photos" className="flex items-center text-2xl font-bold tracking-tight">
      <Image src={logo} alt="" width={28} height={28} className="mr-2" />
      Memo
    </Link>
  );
  const tab = "group/tab flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 text-xs font-medium text-muted aria-[current]:text-accent";

  return (
    <div className="min-h-dvh [--header:4rem] md:pl-60">
      <input
        ref={input}
        type="file"
        accept="image/*,video/*,.heic,.heif,.mkv"
        multiple
        hidden
        onChange={(e) => {
          if (e.target.files) addRef.current(e.target.files);
          e.target.value = "";
        }}
      />

      {/* Desktop side rail */}
      <aside className="fixed inset-y-0 left-0 hidden w-60 flex-col overflow-y-auto gap-1 border-r border-line bg-surface p-4 md:flex">
        <div className="mb-5 pt-1">{brand}</div>
        <button className="btn btn-primary mb-5 min-h-12" onClick={() => input.current?.click()}>
          <Upload size={18} /> Upload
        </button>
        <nav aria-label="Gallery" className="flex flex-col gap-1">
          {[...MAIN, ...EXTRA].map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} aria-current={current(href)}
              className="flex min-h-11 items-center gap-3 rounded-full px-4 font-medium text-muted transition-colors hover:bg-raised hover:text-ink aria-[current]:bg-accent/12 aria-[current]:font-semibold aria-[current]:text-accent">
              <Icon size={19} /> {label}
            </Link>
          ))}
        </nav>
        <div className="mt-auto pt-4">
          <AccountCard />
        </div>
      </aside>

      {/* Phone top bar */}
      <div className="flex items-center gap-1 px-2 pt-[max(0.5rem,env(safe-area-inset-top))] md:hidden">
        <div className="mr-auto">{brand}</div>
        {EXTRA.map(({ href, label, icon: Icon }) => (
          <Link key={href} href={href} aria-label={label} aria-current={current(href)} className="icon-btn aria-[current]:text-accent">
            <Icon size={21} />
          </Link>
        ))}
        <span className="grid size-11 place-items-center">
          <UserButton />
        </span>
      </div>

      <main className="pb-24 md:pb-0">{children}</main>

      {/* Phone tab bar */}
      <nav aria-label="Gallery" className="fixed inset-x-0 bottom-0 z-30 flex border-t border-line bg-surface/95 pt-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))] backdrop-blur-xl md:hidden">
        {MAIN.map(({ href, label, icon: Icon }) => (
          <Link key={href} href={href} aria-current={current(href)} className={tab}>
            <span className="tab-icon"><Icon size={21} /></span> {label}
          </Link>
        ))}
        <button className={`${tab} cursor-pointer`} onClick={() => input.current?.click()}>
          <span className="tab-icon bg-accent text-on-accent"><Upload size={20} /></span> Upload
        </button>
      </nav>

      {dragging && (
        <div className="pointer-events-none fixed inset-3 z-50 grid place-items-center rounded-3xl border-2 border-dashed border-accent bg-bg/95">
          <p className="text-2xl font-semibold">Drop to upload{albumId ? " to this album" : ""}</p>
        </div>
      )}
    </div>
  );
}

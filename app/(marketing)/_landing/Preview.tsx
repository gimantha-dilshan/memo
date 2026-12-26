"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Expand, FolderClosed, Heart, Images, Settings, Trash2, Upload, X } from "lucide-react";
import logo from "@/app/icon.png";
import lake from "@/assets/lake.webp";
import dog from "@/assets/dog.webp";
import friends from "@/assets/friends.webp";
import surf from "@/assets/surf.webp";

const photos = [
  { src: lake, alt: "Rowboat on an alpine lake" },
  { src: dog, alt: "Golden retriever holding a flower" },
  { src: friends, alt: "Friends by the water at sunset" },
  { src: surf, alt: "Surfer riding a turquoise wave" },
];
const views = ["Photos", "Albums"];
const menu = [
  [Images, "Photos"], [FolderClosed, "Albums"], [Heart, "Favourites"],
  [Trash2, "Trash"], [Settings, "Settings"],
] as const;

function GallerySample({ view }: { view: string }) {
  const albums = view === "Albums";
  return (
    <span className="sample" aria-hidden="true">
      <span className="sidebar">
        <b><Image src={logo} alt="" /> Memo</b>
        <span className="upload"><Upload />Upload</span>
        {menu.map(([Icon, name]) => (
          <span key={name} className={view === name ? "selected" : ""}><Icon />{name}</span>
        ))}
      </span>
      <span className="library">
        <b>{view}<span>{albums ? "+ New album" : "Select"}</span></b>
        {albums ? (
          <span className="covers">
            {["The Alps", "Rex", "Weekends", "Surfing"].map((name, i) => (
              <span key={name}>
                <Image src={photos[i].src} alt="" unoptimized />
                {name}<small>1 item</small>
              </span>
            ))}
          </span>
        ) : (
          <span className="timeline">
            May 2026
            <span><Image src={friends} alt="" unoptimized /><Image src={surf} alt="" unoptimized /></span>
            April 2026
            <span><Image src={dog} alt="" unoptimized /><Image src={lake} alt="" unoptimized /></span>
          </span>
        )}
      </span>
    </span>
  );
}

export default function Preview() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [index, setIndex] = useState(-1);
  const [view, setView] = useState(views[0]);

  function show(i: number) {
    setIndex(i);
    dialog.current?.showModal();
  }

  function step(direction: number) {
    setIndex(i => (i + direction + photos.length) % photos.length);
  }

  return (
    <>
      <div className="prints">
        {photos.map(({ src, alt }, i) => (
          <button key={alt} onClick={() => show(i)} aria-label={`Preview sample photo of ${alt}`}>
            <Image src={src} alt={alt} unoptimized loading="eager" />
          </button>
        ))}
      </div>

      {/* ── SCREENSHOT ── */}
      <section aria-label="Inside Memo">
        <div className="view-switch" role="group" aria-label="Sample gallery view">
          {views.map(name => (
            <button key={name} aria-pressed={name === view} onClick={() => setView(name)}>{name}</button>
          ))}
        </div>
        <button className="demo" onClick={() => show(-1)} aria-label={`Enlarge sample ${view} view`}>
          <GallerySample view={view} />
          <Expand aria-hidden />
        </button>
      </section>

      <dialog ref={dialog} aria-label={index < 0 ? "Gallery preview" : "Sample photos"}
        onClick={event => {
          if (event.target === event.currentTarget) dialog.current?.close();
        }}
        onKeyDown={event => {
          if (index < 0) return;
          if (event.key === "ArrowLeft") step(-1);
          if (event.key === "ArrowRight") step(1);
        }}>
        <button aria-label="Close preview" onClick={() => dialog.current?.close()}><X /></button>
        <div className={index < 0 ? "demo-scroll" : undefined}>
          {index < 0 ? <GallerySample view={view} /> : <Image src={photos[index].src} alt={photos[index].alt} unoptimized />}
        </div>
        {index >= 0 && (
          <div aria-live="polite">
            <button aria-label="Previous photo" onClick={() => step(-1)}><ChevronLeft /></button>
            Sample {index + 1} of {photos.length}
            <button aria-label="Next photo" onClick={() => step(1)}><ChevronRight /></button>
          </div>
        )}
      </dialog>
    </>
  );
}

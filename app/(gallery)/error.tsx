"use client";

export default function GalleryError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="grid min-h-[60dvh] place-content-center px-6 text-center" role="alert">
      <h1 className="text-2xl font-semibold">Your gallery did not load</h1>
      <p className="mt-2 text-muted">Check your connection and try again.</p>
      <button className="btn btn-primary mt-5" onClick={reset}>Try again</button>
    </div>
  );
}

"use client";

import { useUser } from "@clerk/nextjs";
import { createContext, useContext, useEffect, useState } from "react";

const Ready = createContext(false);
/** True once the worker controls the page, so /_drive/ URLs will work. */
export const useMediaReady = () => useContext(Ready);

export function ServiceWorkerProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const { isLoaded, user } = useUser();
  const userId = user?.id;

  useEffect(() => {
    if (!("serviceWorker" in navigator) || !isLoaded) return;
    const sw = navigator.serviceWorker;
    // Makes the worker drop its Google token on sign-out.
    const forget = () => sw.controller?.postMessage({ type: "user", id: null });
    if (!userId) return forget();
    const sync = () => {
      if (!sw.controller) return;
      sw.controller.postMessage({ type: "user", id: userId });
      setReady(true);
    };
    sw.addEventListener("controllerchange", sync);
    sw.register("/sw.js")
      .then(() => sw.ready)
      .then((registration) => {
        // After a hard reload nothing controls the page until it is claimed.
        if (!sw.controller) registration.active?.postMessage({ type: "claim" });
        sync();
      })
      .catch((error) => console.error("Service worker failed", error));
    return () => {
      sw.removeEventListener("controllerchange", sync);
      forget();
    };
  }, [isLoaded, userId]);

  return <Ready.Provider value={ready}>{children}</Ready.Provider>;
}

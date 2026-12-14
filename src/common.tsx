import React, { useEffect, useRef } from "react";
import {
  X,
  Feather,
  Flame,
  Disc,
  Star,
  KeyRound,
  Utensils,
  Bell,
  Gem,
  Crown,
  Sun,
  Moon,
  Drama,
} from "lucide-react";
import type { Genre } from "../domain/schema";
export const icons = {
  key: KeyRound,
  flame: Flame,
  disc: Disc,
  star: Star,
  feather: Feather,
  spoon: Utensils,
  bell: Bell,
  gem: Gem,
  crown: Crown,
};
export const genreInfo = {
  fantasy: { label: "Epic fantasy", icon: Sun },
  horror: { label: "Horror", icon: Moon },
  comedy: { label: "Comedy", icon: Drama },
};
export function GenreTag({ genre }: { genre: Genre }) {
  const { label, icon: Icon } = genreInfo[genre];
  return (
    <span className="eyebrow">
      <Icon size={16} /> {label}
    </span>
  );
}
export function Modal({
  close,
  children,
  label,
}: {
  close: () => void;
  children: React.ReactNode;
  label: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={label}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div className="paper">
        <button aria-label="Close" className="circle close" onClick={close}>
          <X />
        </button>
        {children}
      </div>
    </dialog>
  );
}
export function read(key: string) {
  try {
    return JSON.parse(localStorage.getItem("sw:" + key) ?? "null");
  } catch {
    return null;
  }
}
export function write(key: string, data: unknown) {
  try {
    localStorage.setItem("sw:" + key, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}
export async function api(
  path: string,
  body?: unknown,
  method = body ? "POST" : "GET",
) {
  const r = await fetch("./api/" + path, {
    method,
    headers: { "Content-Type": "application/json", "X-Stillworld": "studio" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const j = await r
    .json()
    .catch(() => ({ error: "Open the local Studio server first." }));
  if (!r.ok || (j.error && !j.status))
    throw Error(j.error || "Request failed.");
  return j;
}
declare global {
  interface Window {
    stillworldArt?: Record<string, string>;
  }
}
export function imageUrl(uri: string) {
  return window.stillworldArt?.[uri] ?? uri;
}
export function art(
  a: { assets: { id: string; uri: string }[]; scenes: { assetId: string }[] },
  i: number,
) {
  return imageUrl(a.assets.find((x) => x.id === a.scenes[i].assetId)!.uri);
}
export function makeAmbience() {
  const ctx = new AudioContext(),
    master = ctx.createGain();
  master.gain.value = 0;
  master.gain.linearRampToValueAtTime(0.055, ctx.currentTime + 1);
  master.connect(ctx.destination);
  for (const [i, f] of [110, 164.81, 220.3, 329.63, 493.88].entries()) {
    const o = ctx.createOscillator(),
      l = ctx.createOscillator(),
      g = ctx.createGain(),
      m = ctx.createGain();
    l.frequency.value = 0.043 + i * 0.011;
    m.gain.value = 0.18 / (i + 1);
    l.connect(m);
    m.connect(g.gain);
    g.gain.value = 0.23 / (i + 1);
    o.frequency.value = f;
    o.connect(g);
    g.connect(master);
    o.start();
    l.start();
  }
  return () => {
    master.gain.setTargetAtTime(0, ctx.currentTime, 0.08);
    setTimeout(() => ctx.close(), 400);
  };
}

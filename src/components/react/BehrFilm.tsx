// The film that opens "Make the Behr". It plays once per visit, muted, and can be
// skipped at any time; then the page underneath (the game) is revealed.
//
// It is skipped entirely for visitors who ask for reduced motion, and on repeat
// views in the same tab. An inline script in the page <head> adds .jb-film-seen to
// <html> before first paint in those cases, so the film never flashes up.
import { useEffect, useRef, useState } from "react";

const SEEN_KEY = "jb-film-seen";

export default function BehrFilm({ src, poster }: { src: string; poster: string }) {
  const video = useRef<HTMLVideoElement>(null);
  const [open, setOpen] = useState(true);
  const [leaving, setLeaving] = useState(false);
  const [muted, setMuted] = useState(true);
  const [ended, setEnded] = useState(false);

  // Decide on the client whether to show it at all.
  useEffect(() => {
    const skip =
      document.documentElement.classList.contains(SEEN_KEY) ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (skip) return setOpen(false);
    // Behind the password screen the film waits; it starts once the page is unlocked.
    const start = () => {
      document.documentElement.classList.add("jb-film-open");
      video.current?.play().catch(() => {});
    };
    if (document.documentElement.classList.contains("jb-unlocked")) start();
    else window.addEventListener("jb-unlocked", start, { once: true });
    return () => {
      window.removeEventListener("jb-unlocked", start);
      document.documentElement.classList.remove("jb-film-open");
    };
  }, []);

  // "Watch the film" links elsewhere on the page replay it.
  useEffect(() => {
    const replay = () => {
      document.documentElement.classList.remove(SEEN_KEY);
      document.documentElement.classList.add("jb-film-open");
      setEnded(false);
      setLeaving(false);
      setOpen(true);
      requestAnimationFrame(() => {
        if (!video.current) return;
        video.current.currentTime = 0;
        video.current.play().catch(() => {});
      });
    };
    window.addEventListener("jb-film-replay", replay);
    return () => window.removeEventListener("jb-film-replay", replay);
  }, []);

  function close() {
    if (leaving) return;
    setLeaving(true);
    try {
      sessionStorage.setItem(SEEN_KEY, "1");
    } catch {}
    video.current?.pause();
    setTimeout(() => {
      setOpen(false);
      document.documentElement.classList.remove("jb-film-open");
      document.documentElement.classList.add(SEEN_KEY);
    }, 700);
  }

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, leaving]);

  if (!open) return null;
  return (
    <div className={`jb-film ${leaving ? "leaving" : ""}`} role="dialog" aria-label="The Behr, a short film">
      <video
        ref={video}
        className="jb-film-video"
        src={src}
        poster={poster}
        muted={muted}
        playsInline
        preload="auto"
        onEnded={() => setEnded(true)}
        onClick={() => (ended ? close() : undefined)}
      />
      <div className="jb-film-top">
        <span className="jb-film-title">The Behr · Nº 01 to 50</span>
        <span className="jb-film-controls">
          <button className="jb-film-btn" onClick={() => setMuted((m) => !m)} aria-pressed={!muted}>
            {muted ? "Sound on" : "Sound off"}
          </button>
          <button className="jb-film-btn" onClick={close}>
            Skip
          </button>
        </span>
      </div>
      <div className={`jb-film-end ${ended ? "on" : ""}`} aria-hidden={!ended}>
        <p className="jb-film-line">Made by hand in Brooklyn. Fifty, each one to order.</p>
        <button className="jb-btn" onClick={close} tabIndex={ended ? 0 : -1}>
          Make it yourself <span aria-hidden="true">+</span>
        </button>
      </div>
    </div>
  );
}

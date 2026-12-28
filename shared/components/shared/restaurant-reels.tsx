"use client";
import { useRef, useState } from "react";
import { Dialog, DialogContent, DialogTitle } from "../ui/dialog";
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  X,
} from "lucide-react";
import { useRouter } from "next/navigation";

import type { Campaign } from "@/shared/lib/campaigns";
export function RestaurantReels({ reels }: { reels: Campaign[] }) {
  const [index, setIndex] = useState<number | null>(null);
  const [paused, setPaused] = useState(false);
  const video = useRef<HTMLVideoElement>(null);
  const start = useRef(0);
  const router = useRouter();
  const {
    key: cover,
    title,
    caption,
    href,
    price,
  } = reels[index ?? 0] ?? reels[0];
  function move(delta: number) {
    const next = (index ?? 0) + delta;
    video.current?.parentElement?.style.setProperty("--played", "0%");
    setIndex(next >= reels.length ? null : Math.max(0, next));
  }
  function toggle() {
    const player = video.current;
    if (player?.paused) void player.play();
    else player?.pause();
  }
  return (
    <>
      <section className="reels" aria-label="Ролики Brasa">
        {reels.map(({ key, tag, title, price }, i) => (
          <button
            key={key}
            className={"spot spot-" + key}
            onClick={() => setIndex(i)}
          >
            <span className="spot-copy">
              <small>{tag}</small>
              <strong>{title}</strong>
              <span className="spot-value">
                <Play size={14} fill="currentColor" />
                {key === "fire" ? "от " : ""}
                {price} ₽
              </span>
            </span>
            <span className="spot-img" />
          </button>
        ))}
      </section>
      <Dialog
        open={index !== null}
        onOpenChange={(open) => {
          if (!open) setIndex(null);
        }}
      >
        <DialogContent
          showCloseButton={false}
          aria-describedby={undefined}
          className="reel-view"
          onKeyDown={(e) => {
            if (e.key === "ArrowRight") move(1);
            if (e.key === "ArrowLeft") move(-1);
          }}
          onTouchStart={(e) => {
            start.current = e.touches[0].clientY;
          }}
          onTouchEnd={(e) => {
            const dy = start.current - e.changedTouches[0].clientY;
            if (Math.abs(dy) > 55) move(Math.sign(dy));
          }}
        >
          {index !== null && (
            <>
              <video
                ref={video}
                key={index}
                poster={
                  cover === "milk"
                    ? "/menu/cookie.webp"
                    : "/brasa/" + cover + ".webp"
                }
                src={"/brasa/" + (cover === "milk" ? "shake" : cover) + ".mp4"}
                muted
                autoPlay
                playsInline
                onEnded={() => move(1)}
                onPlay={() => setPaused(false)}
                onPause={() => setPaused(true)}
                onClick={toggle}
                onTimeUpdate={(e) => {
                  const v = e.currentTarget;
                  v.parentElement?.style.setProperty(
                    "--played",
                    100 * (v.currentTime / v.duration || 0) + "%",
                  );
                }}
              />
              <div className="reel-bars">
                {reels.map(({ key }, i) => (
                  <i
                    key={key}
                    style={{
                      backgroundSize:
                        (i === index
                          ? "var(--played,0%)"
                          : i < index
                            ? "100%"
                            : "0%") + " 100%",
                    }}
                  />
                ))}
              </div>
              <div className="reel-controls">
                <strong>Brasa</strong>
                <button
                  aria-label={paused ? "Продолжить" : "Пауза"}
                  onClick={toggle}
                >
                  {paused ? <Play /> : <Pause />}
                </button>
                <button
                  aria-label="Закрыть ролик"
                  onClick={() => setIndex(null)}
                >
                  <X />
                </button>
              </div>
              <div className="reel-switch">
                {index > 0 && (
                  <button
                    aria-label="Предыдущий ролик"
                    onClick={() => move(-1)}
                  >
                    <ChevronLeft />
                  </button>
                )}
                <button aria-label="Следующий ролик" onClick={() => move(1)}>
                  <ChevronRight />
                </button>
              </div>
              <div className="reel-caption">
                <DialogTitle>{title}</DialogTitle>
                <p>{caption}</p>
                <button
                  className="menu-link"
                  onClick={() => {
                    setIndex(null);
                    router.push(href, { scroll: false });
                  }}
                >
                  Выбрать · {cover === "fire" ? "от " : ""}
                  {price} ₽
                  <ArrowUpRight size={18} />
                </button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

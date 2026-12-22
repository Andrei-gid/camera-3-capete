import { useEffect, useRef, useState, type MouseEvent } from "react";
import BigOrderButton from "@/components/BigOrderButton";
import { useCameraProduct } from "@/hooks/useCameraProduct";
import "./RealHeadsVideo.css";

// Real footage of the 3-head camera with a Romanian voice-over. Same design as the kitchen-video block of
// sellex.ro. Starts muted (browsers block sound); "Ascultă prezentarea" restarts it from 0 with the voice.
const SRC = "/video/trei-capete-v1.mp4";
const POSTER = "/video/trei-capete-v1-poster.webp";
const DURATION = 48.4;

const CHAPTERS = [
  { t: 0, label: "Prezentare", img: "/video/capete/c1.webp" },
  { t: 13.5, label: "Cap central", img: "/video/capete/c2.webp" },
  { t: 33.8, label: "Cap dreapta", img: "/video/capete/c3.webp" },
  { t: 39.2, label: "Cap stânga", img: "/video/capete/c4.webp" },
];

/** Short on-screen captions, timed to the voice-over. */
const CAPTIONS = [
  { t: 0, text: "3 capete rotative, 3 proiectoare LED" },
  { t: 5.8, text: "Bluetooth: conectare rapidă la telefon" },
  { t: 9.6, text: "Internet prin Wi-Fi sau prin cablu" },
  { t: 13.1, text: "Funcționează prin internet" },
  { t: 15.9, text: "Vezi totul din orice colț al lumii" },
  { t: 18.9, text: "Microfon și difuzor: asculți și vorbești" },
  { t: 26.6, text: "Motor PTZ: stânga, dreapta, sus, jos" },
  { t: 33.8, text: "Rotești oricare cap din aplicație" },
  { t: 39.2, text: "Fiecare cap se mișcă separat" },
  { t: 44.6, text: "3 capete, 3 zone supravegheate" },
];

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
const activeIndex = (list: { t: number }[], time: number) => {
  let i = 0;
  list.forEach((x, k) => { if (time >= x.t) i = k; });
  return i;
};

const RealHeadsVideo = () => {
  const product = useCameraProduct();
  const ref = useRef<HTMLVideoElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const [load, setLoad] = useState(false);
  const [inView, setInView] = useState(false);
  const [time, setTime] = useState(0);
  const [muted, setMuted] = useState(true);

  // load the file only near the screen, play only while visible (saves mobile data)
  useEffect(() => {
    const el = boxRef.current;
    if (!el || typeof IntersectionObserver === "undefined") { setLoad(true); setInView(true); return; }
    const near = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setLoad(true); near.disconnect(); } }, { rootMargin: "400px 0px" });
    const vis = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { threshold: 0.3 });
    near.observe(el); vis.observe(el);
    return () => { near.disconnect(); vis.disconnect(); };
  }, []);

  useEffect(() => {
    const v = ref.current;
    if (!v || !load) return;
    if (inView) v.play().catch(() => {});
    else v.pause();
  }, [inView, load]);

  const jump = (t: number) => {
    const v = ref.current;
    if (!v) return;
    v.currentTime = t;
    v.play().catch(() => {});
  };

  const listen = () => {
    const v = ref.current;
    if (!v) return;
    v.muted = false;
    setMuted(false);
    jump(0);
  };

  const mute = () => {
    const v = ref.current;
    if (!v) return;
    v.muted = true;
    setMuted(true);
  };

  const onCta = (e: MouseEvent<HTMLAnchorElement | HTMLButtonElement>) => {
    const el = document.getElementById("comanda");
    if (!el) return;
    e.preventDefault();
    el.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const ch = activeIndex(CHAPTERS, time);
  const cap = activeIndex(CAPTIONS, time);

  return (
    <section className="rhv" aria-labelledby="rhv-title">
      <p className="rhv-eyebrow"><span className="rhv-rec" aria-hidden="true" />FILMARE REALĂ, NU ANIMAȚIE</p>
      <h2 id="rhv-title" className="rhv-h">3 capete rotative<br />controlate din telefon</h2>
      <p className="rhv-sub">Fiecare cap are propriul motor PTZ. Îl rotești din aplicație, din orice colț al lumii.</p>

      <div className="rhv-card">
        <div className="rhv-player" ref={boxRef}>
          <video
            ref={ref}
            src={load ? SRC : undefined}
            poster={POSTER}
            muted
            loop
            playsInline
            preload="none"
            onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
            aria-label="Camera cu trei capete rotative, filmată în timp ce fiecare cap se mișcă"
          />
          <span className="rhv-badge"><i aria-hidden="true" />VIDEO REAL</span>
          {!muted && (
            <button type="button" className="rhv-snd" onClick={mute} aria-label="Oprește sunetul">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4z" /><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" /></svg>
            </button>
          )}
          <div className="rhv-caption" key={cap}>{CAPTIONS[cap].text}</div>
          <span className="rhv-bar" aria-hidden="true"><i style={{ width: `${Math.min(100, (time / DURATION) * 100)}%` }} /></span>
        </div>

        {muted && (
          <button type="button" className="rhv-listen" onClick={listen}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4z" /><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" /></svg>
            Ascultă prezentarea
            <em>{fmt(DURATION)}</em>
          </button>
        )}

        <div className="rhv-chaps">
          {CHAPTERS.map((c, i) => (
            <button key={c.label} type="button" className={"rhv-chap" + (i === ch ? " is-on" : "")} onClick={() => jump(c.t)}>
              <span className="rhv-th"><img src={c.img} alt="" loading="lazy" decoding="async" /><em>{fmt(c.t)}</em></span>
              <span className="rhv-cl">{c.label}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="rhv-cta"><BigOrderButton href="#comanda" onClick={onCta} price={product.price} /></div>
    </section>
  );
};

export default RealHeadsVideo;

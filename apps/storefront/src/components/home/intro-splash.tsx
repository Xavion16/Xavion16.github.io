"use client"

import { useEffect, useRef, useState } from "react"

const SEEN_KEY = "arion-intro-seen"
/** Yazının tek başına görüneceği süre (ms) */
const HOLD_MS = 1100
/** Harflerin pencereye dönüşüp açılma süresi (ms) */
const OPEN_MS = 2200
/** Videonun bitmesine bu kadar saniye kala yavaşça silinmeye başlar */
const FADE_S = 2.5

/**
 * İlk açılış (DECISIONS #104): tam ekran, kendi kendine oynar. Altın ARION yazısı görünür, harfler pencereye
 * dönüşüp açılır ve içinden beyaz ARION atı videosu oynar; video sonuna doğru yavaşça silinerek kaybolur ve
 * site (Kadın / Erkek seçimi) kalır. Aynı oturumda tekrar gösterilmez; "Geç" ya da Esc ile hemen kapanır.
 * prefers-reduced-motion: hiç gösterilmez. JS çalışmazsa CSS ile kendiliğinden kaybolur.
 */
export function IntroSplash({ video, poster, skipLabel, label }: { video: string; poster: string; skipLabel: string; label: string }) {
  const [state, setState] = useState<"show" | "leaving" | "gone">("show")
  const [t, setT] = useState(0)
  const videoRef = useRef<HTMLVideoElement>(null)
  const started = useRef(false)

  const leave = () => {
    setState((s) => (s === "show" ? "leaving" : s))
    try {
      sessionStorage.setItem(SEEN_KEY, "1")
    } catch {
      /* depolama kapalı */
    }
  }

  useEffect(() => {
    let seen = false
    try {
      seen = sessionStorage.getItem(SEEN_KEY) === "1"
    } catch {
      /* depolama kapalı */
    }
    if (seen || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- tarayıcı tercihi yalnızca istemcide okunur
      setState("gone")
      return
    }
    document.documentElement.style.overflow = "hidden"
    // Zamanlayıcı rAF yerine setInterval: sekme arka plandayken de ilerler
    const t0 = performance.now()
    const timer = window.setInterval(() => {
      const elapsed = performance.now() - t0
      setT(elapsed)
      if (elapsed >= HOLD_MS && !started.current) {
        started.current = true
        void videoRef.current?.play().catch(() => leave())
      }
      if (elapsed >= HOLD_MS + OPEN_MS + 100) window.clearInterval(timer)
    }, 16)
    // Güvenlik: video hiç başlamazsa (arka plan sekmesi, güç tasarrufu) sayfa kilitli kalmasın
    const watchdog = window.setTimeout(leave, 15000)
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && leave()
    window.addEventListener("keydown", onKey)
    return () => {
      window.clearInterval(timer)
      window.clearTimeout(watchdog)
      window.removeEventListener("keydown", onKey)
      document.documentElement.style.overflow = ""
    }
  }, [])

  // Silinme bitince açılış kaldırılır
  useEffect(() => {
    if (state === "show") return
    document.documentElement.style.overflow = ""
    if (state !== "leaving") return
    const id = window.setTimeout(() => setState("gone"), FADE_S * 1000)
    return () => window.clearTimeout(id)
  }, [state])

  if (state === "gone") return null

  const ease = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x))
  const open = ease((t - HOLD_MS) / OPEN_MS)
  const scale = 1 + Math.pow(open, 2.2) * 36
  const goldOpacity = 1 - ease((t - HOLD_MS) / 500)
  const veilOpacity = 1 - ease((t - HOLD_MS - OPEN_MS * 0.55) / (OPEN_MS * 0.45))
  const leaving = state === "leaving"

  const word = (fill: string) => (
    <text
      x="50%"
      y="50%"
      textAnchor="middle"
      dominantBaseline="central"
      fill={fill}
      style={{ fontFamily: "var(--font-display)", fontSize: "min(24vw, 38vh)", letterSpacing: "0.06em" }}
    >
      ARION
    </text>
  )

  return (
    <div
      role="dialog"
      aria-label={label}
      className="intro-splash fixed inset-0 z-[90]"
      style={{ opacity: leaving ? 0 : 1, transition: `opacity ${FADE_S}s ease-in-out`, pointerEvents: leaving ? "none" : undefined }}
      data-testid="intro-splash"
    >
      <div className="absolute inset-0 bg-void" />
      <video
        ref={videoRef}
        src={video}
        poster={poster}
        muted
        playsInline
        preload="auto"
        onTimeUpdate={(e) => {
          const v = e.currentTarget
          if (Number.isFinite(v.duration) && v.duration - v.currentTime <= FADE_S) leave()
        }}
        onEnded={leave}
        className="absolute inset-0 size-full object-cover"
        style={{ filter: leaving ? "blur(12px)" : "blur(0px)", transition: `filter ${FADE_S}s ease-in` }}
        aria-hidden="true"
      />
      <svg className="absolute inset-0 size-full" aria-hidden="true">
        <defs>
          <linearGradient id="splash-gold" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#f1dc9a" />
            <stop offset="45%" stopColor="#c9a253" />
            <stop offset="100%" stopColor="#7a5a1c" />
          </linearGradient>
          <mask id="splash-window">
            <rect width="100%" height="100%" fill="white" />
            <g style={{ transformBox: "view-box", transformOrigin: "50% 50%", transform: `scale(${scale})` }}>{word("black")}</g>
          </mask>
        </defs>
        <rect width="100%" height="100%" fill="#0a0908" mask="url(#splash-window)" style={{ opacity: veilOpacity }} />
        <g style={{ transformBox: "view-box", transformOrigin: "50% 50%", transform: `scale(${scale})`, opacity: goldOpacity }}>
          {word("url(#splash-gold)")}
        </g>
      </svg>
      <button
        type="button"
        onClick={leave}
        className="absolute right-4 bottom-6 min-h-11 rounded-[2px] border border-chalk/30 bg-void/60 px-5 text-[0.72rem] font-medium tracking-[0.2em] text-chalk/85 uppercase backdrop-blur hover:text-chalk sm:right-8"
        data-testid="intro-skip"
      >
        {skipLabel}
      </button>
    </div>
  )
}

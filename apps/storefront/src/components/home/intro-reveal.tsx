"use client"

import Image from "next/image"
import { useEffect, useLayoutEffect, useRef, useState } from "react"

const SEEN_KEY = "arion-intro-seen"

/**
 * Açılış (DECISIONS #099): altın ARION yazısı; kaydırdıkça harfler pencereye dönüşüp büyür
 * ve içindeki görüntü tüm ekranı kaplar, sonra site devam eder. `video` verilirse görüntü kaydırmayla
 * ileri-geri oynayan videodur (her kare anahtar kare olarak kodlanır; poster = image).
 * Video sonuna gelince açılış tamamen kaldırılır (DECISIONS #102): sayfa Kadın / Erkek seçimiyle devam eder,
 * yukarı kaydırınca geri gelmez; aynı oturumda tekrar gösterilmez. prefers-reduced-motion: hiç gösterilmez.
 */
export function IntroReveal({
  image,
  frames,
  video,
  scrollHint,
  label,
}: {
  image: string
  /** Aynı kamera açısından çekilmiş kareler: kaydırdıkça döngüyle birbirine geçer (ARION atı dörtnala) */
  frames?: string[]
  video?: string
  scrollHint: string
  label: string
}) {
  const ref = useRef<HTMLElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const [p, setP] = useState(0)
  const [reduced, setReduced] = useState(false)
  const [done, setDone] = useState(false)
  /** Kaldırma anında korunacak kaydırma konumu (bölüm yüksekliği kadar yukarı) */
  const pendingScroll = useRef<number | null>(null)
  // Sunucu bayt aralığı (Range) desteklemese de ileri-geri sarılabilsin diye video bellekten (blob) oynatılır
  const [videoSrc, setVideoSrc] = useState<string | null>(null)
  useEffect(() => {
    if (!video || reduced) return
    let url: string | null = null
    let cancelled = false
    fetch(video)
      .then((r) => r.blob())
      .then((b) => {
        if (cancelled) return
        url = URL.createObjectURL(b)
        setVideoSrc(url)
      })
      .catch(() => {})
    return () => {
      cancelled = true
      if (url) URL.revokeObjectURL(url)
    }
  }, [video, reduced])

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)")
    let seen = false
    try {
      seen = sessionStorage.getItem(SEEN_KEY) === "1"
    } catch {
      /* depolama kapalı */
    }
    if (seen || mq.matches) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- tarayıcı tercihi yalnızca istemcide okunur
      setDone(true)
      return
    }
    const syncMotion = () => setReduced(mq.matches)
    syncMotion()
    mq.addEventListener("change", syncMotion)
    const onScroll = () => {
      const el = ref.current
      if (!el) return
      const r = el.getBoundingClientRect()
      const total = r.height - window.innerHeight
      const next = total > 0 ? Math.min(1, Math.max(0, -r.top / total)) : 0
      setP(next)
      // Video bitti: açılışı kaldır, kullanıcıyı aynı görsel noktada (seçim kısmının başında) tut
      if (next >= 0.999) {
        pendingScroll.current = window.scrollY - el.offsetHeight
        try {
          sessionStorage.setItem(SEEN_KEY, "1")
        } catch {
          /* depolama kapalı */
        }
        setDone(true)
      }
    }
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    window.addEventListener("resize", onScroll)
    return () => {
      mq.removeEventListener("change", syncMotion)
      window.removeEventListener("scroll", onScroll)
      window.removeEventListener("resize", onScroll)
    }
  }, [])

  useLayoutEffect(() => {
    if (done && pendingScroll.current !== null) {
      window.scrollTo(0, Math.max(0, pendingScroll.current))
      pendingScroll.current = null
    }
  }, [done])

  // Video: kaydırma ilerlemesi → oynatma konumu
  useEffect(() => {
    const v = videoRef.current
    if (!v || reduced || !Number.isFinite(v.duration) || v.duration <= 0) return
    v.currentTime = Math.min(v.duration - 0.05, Math.max(0, (p - 0.12) / 0.88) * v.duration)
  }, [p, reduced, videoSrc])

  const smooth = (a: number, b: number, x: number) => {
    const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)
  }
  // 0 → 0.15: altın yazı; 0.1 → 0.7: harfler pencere olur ve büyür; 0.45 → 0.75: örtü kalkar; 0.75 → 1: slogan
  const scale = 1 + Math.pow(smooth(0.1, 0.75, p), 2.2) * 36
  const goldOpacity = reduced ? 1 : 1 - smooth(0.02, 0.18, p)
  const veilOpacity = reduced ? 0.55 : 1 - smooth(0.45, 0.78, p)
  const imageScale = reduced ? 1 : 1.18 - smooth(0.1, 0.9, p) * 0.18
  // Kare döngüsü: ilerleme boyunca 3 adım döngüsü; komşu kareler arasında yumuşak geçiş
  const n = frames?.length ?? 0
  const loop = n ? (p * n * 3) % n : 0
  const frameOpacity = (i: number) => {
    const d = Math.abs(loop - i)
    return Math.max(0, 1 - Math.min(d, n - d))
  }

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

  if (done) return null

  return (
    <section ref={ref} aria-label={label} className="relative -mt-[76px]" style={{ height: reduced ? "100svh" : "420svh" }} data-testid="intro-reveal">
      <div className="sticky top-0 h-svh overflow-hidden bg-void">
        <div
          className="absolute inset-0"
          style={{
            transform: `scale(${imageScale})`,
            // Sona doğru video silinerek kaybolur (DECISIONS #103)
            opacity: reduced ? 1 : 1 - smooth(0.84, 0.985, p),
            filter: reduced ? undefined : `blur(${smooth(0.84, 0.985, p) * 12}px)`,
          }}
          aria-hidden="true"
        >
          {frames?.length && !reduced ? (
            frames.map((src, i) => (
              <div key={src} className="absolute inset-0" style={{ opacity: frameOpacity(i) }}>
                <Image src={src} alt="" fill priority={i === 0} sizes="100vw" className="object-cover object-[50%_55%]" />
              </div>
            ))
          ) : video && !reduced ? (
            <video
              ref={videoRef}
              src={videoSrc ?? undefined}
              poster={image}
              muted
              playsInline
              preload="auto"
              className="size-full object-cover"
              data-testid="intro-video"
            />
          ) : (
            <Image src={image} alt="" fill priority sizes="100vw" className="object-cover object-[68%_60%]" />
          )}
        </div>

        <svg className="absolute inset-0 size-full" aria-hidden="true">
          <defs>
            <linearGradient id="arion-gold" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#f1dc9a" />
              <stop offset="45%" stopColor="#c9a253" />
              <stop offset="100%" stopColor="#7a5a1c" />
            </linearGradient>
            <mask id="arion-window">
              <rect width="100%" height="100%" fill="white" />
              <g style={{ transformBox: "view-box", transformOrigin: "50% 50%", transform: `scale(${scale})` }}>{word("black")}</g>
            </mask>
          </defs>
          {/* Sıcak siyah örtü: harfler pencere olur */}
          <rect width="100%" height="100%" fill="#0a0908" mask="url(#arion-window)" style={{ opacity: veilOpacity }} />
          {/* Başlangıçta altın yazı */}
          <g style={{ transformBox: "view-box", transformOrigin: "50% 50%", transform: `scale(${scale})`, opacity: goldOpacity }}>{word("url(#arion-gold)")}</g>
        </svg>

        {!reduced ? (
          <div className="pointer-events-none absolute inset-x-0 bottom-8 flex flex-col items-center gap-2 text-xs tracking-[0.3em] text-chalk/70 uppercase" style={{ opacity: 1 - smooth(0, 0.08, p) }}>
            <span>{scrollHint}</span>
            <span className="h-10 w-px animate-pulse bg-ember" aria-hidden="true" />
          </div>
        ) : null}
      </div>
    </section>
  )
}

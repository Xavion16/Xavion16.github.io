"use client"

import Image from "next/image"
import { useEffect, useRef, useState } from "react"

/**
 * Açılış (DECISIONS #099): altın ARION yazısı; kaydırdıkça harfler pencereye dönüşüp büyür
 * ve içindeki görüntü tüm ekranı kaplar, sonra site devam eder. `video` verilirse görüntü kaydırmayla
 * ileri-geri oynayan videodur (her kare anahtar kare olarak kodlanır; poster = image).
 * prefers-reduced-motion: hareket yok, yazı ve görsel sabit.
 */
export function IntroReveal({
  image,
  frames,
  video,
  tagline,
  scrollHint,
  label,
}: {
  image: string
  /** Aynı kamera açısından çekilmiş kareler: kaydırdıkça döngüyle birbirine geçer (ARION atı dörtnala) */
  frames?: string[]
  video?: string
  tagline: string
  scrollHint: string
  label: string
}) {
  const ref = useRef<HTMLElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const [p, setP] = useState(0)
  const [reduced, setReduced] = useState(false)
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
    const syncMotion = () => setReduced(mq.matches)
    syncMotion()
    mq.addEventListener("change", syncMotion)
    const onScroll = () => {
      const el = ref.current
      if (!el) return
      const r = el.getBoundingClientRect()
      const total = r.height - window.innerHeight
      setP(total > 0 ? Math.min(1, Math.max(0, -r.top / total)) : 0)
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

  // Video: kaydırma ilerlemesi → oynatma konumu
  useEffect(() => {
    const v = videoRef.current
    if (!v || reduced || !Number.isFinite(v.duration) || v.duration <= 0) return
    v.currentTime = Math.min(v.duration - 0.05, Math.max(0, (p - 0.05) / 0.95) * v.duration)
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
  const taglineOpacity = reduced ? 1 : smooth(0.72, 0.9, p)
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

  return (
    <section ref={ref} aria-label={label} className="relative -mt-[76px]" style={{ height: reduced ? "100svh" : "260svh" }} data-testid="intro-reveal">
      <div className="sticky top-0 h-svh overflow-hidden bg-void">
        <div className="absolute inset-0" style={{ transform: `scale(${imageScale})` }} aria-hidden="true">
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


        <div className="pointer-events-none absolute inset-x-0 bottom-[12vh] text-center" style={{ opacity: taglineOpacity }}>
          <p className="font-display text-4xl text-chalk italic sm:text-6xl">{tagline}</p>
        </div>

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

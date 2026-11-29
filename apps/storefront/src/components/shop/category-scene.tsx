"use client"

import Image from "next/image"
import { useEffect, useRef, useState } from "react"
import { cn } from "@/lib/utils"

export type SceneChapter = { eyebrow: string; title: string; body: string }

/**
 * Kaydırmaya bağlı kategori sahnesi (DECISIONS #095). Aynı kamera açısıyla üretilmiş kareler
 * sayfa kaydırıldıkça birbirine geçer; her kareye bir anlatım bölümü eşlik eder.
 * prefers-reduced-motion: hareket yok, son kare ve tüm metin sabit gösterilir.
 */
export function CategoryScene({ frames, chapters, label, note }: { frames: string[]; chapters: SceneChapter[]; label: string; note: string }) {
  const ref = useRef<HTMLElement>(null)
  const [progress, setProgress] = useState(0)
  const [reduced, setReduced] = useState(false)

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
      setProgress(total > 0 ? Math.min(1, Math.max(0, -r.top / total)) : 0)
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

  if (reduced) {
    return (
      <section aria-label={label} className="mx-auto max-w-[1600px] px-4 py-16 sm:px-8">
        <div className="relative aspect-video overflow-hidden rounded-[4px]">
          <Image src={frames[frames.length - 1]!} alt="" fill sizes="100vw" className="object-cover" />
        </div>
        <ol className="mt-8 grid gap-6 md:grid-cols-3">
          {chapters.map((c) => (
            <li key={c.title}>
              <p className="eyebrow text-ember">{c.eyebrow}</p>
              <p className="mt-2 font-display text-2xl">{c.title}</p>
              <p className="mt-2 text-sm text-smoke">{c.body}</p>
            </li>
          ))}
        </ol>
        <p className="mt-6 text-xs text-smoke">{note}</p>
      </section>
    )
  }

  // Kare konumu: 0..(n-1) arasında sürekli değer; komşu iki kare arasında yumuşak geçiş
  const pos = progress * (frames.length - 1)
  const chapterIdx = Math.min(chapters.length - 1, Math.floor(progress * chapters.length))

  return (
    <section ref={ref} aria-label={label} className="relative" style={{ height: `${Math.max(2, frames.length) * 90}vh` }} data-testid="category-scene">
      <div className="sticky top-0 h-svh overflow-hidden bg-void">
        {frames.map((src, i) => {
          const opacity = Math.max(0, 1 - Math.abs(pos - i))
          return (
            <div key={src} className="absolute inset-0" style={{ opacity, transform: `scale(${1.04 - progress * 0.04})` }} aria-hidden="true">
              <Image src={src} alt="" fill sizes="100vw" className="object-cover object-[70%_50%]" priority={i === 0} />
            </div>
          )
        })}
        {/* Okunabilirlik için soldan karartma */}
        <div className="absolute inset-0 bg-[linear-gradient(90deg,rgb(10_9_8/0.85)_0%,rgb(10_9_8/0.55)_40%,transparent_70%)]" aria-hidden="true" />
        <div className="relative mx-auto flex h-full max-w-[1600px] items-end px-4 pb-16 sm:items-center sm:px-8 sm:pb-0">
          <div className="max-w-md">
            {chapters.map((c, i) => (
              <div
                key={c.title}
                className={cn("transition-all duration-500", i === chapterIdx ? "translate-y-0 opacity-100" : "pointer-events-none absolute translate-y-4 opacity-0")}
                aria-hidden={i !== chapterIdx}
              >
                <p className="eyebrow text-ember">{c.eyebrow}</p>
                <p className="condensed mt-3 text-headline">{c.title}</p>
                <p className="mt-4 leading-relaxed text-chalk/85">{c.body}</p>
              </div>
            ))}
            <div className="mt-8 flex gap-2" aria-hidden="true">
              {chapters.map((c, i) => (
                <span key={c.title} className={cn("h-0.5 w-10 rounded-full transition-colors", i <= chapterIdx ? "bg-ember" : "bg-chalk/20")} />
              ))}
            </div>
            <p className="mt-6 text-xs text-chalk/60">{note}</p>
          </div>
        </div>
      </div>
    </section>
  )
}

"use client"

import { useTranslations } from "next-intl"
import { useEffect, useState } from "react"
import { cn } from "@/lib/utils"

/** Mobilde aşağı kaydırınca alttan çıkan ürün çubuğu (DECISIONS #096): fiyat + numara seçimine dönüş */
export function MobileBuyBar({ name, priceLabel }: { name: string; priceLabel: string | null }) {
  const t = useTranslations("shop.product.mobileBar")
  const [show, setShow] = useState(false)
  useEffect(() => {
    const onScroll = () => setShow(window.scrollY > window.innerHeight * 0.9)
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [])
  return (
    <div
      className={cn(
        "glass fixed inset-x-0 bottom-0 z-40 border-t border-chalk/10 px-4 py-3 transition-transform duration-300 motion-reduce:transition-none lg:hidden",
        show ? "translate-y-0" : "pointer-events-none translate-y-full",
      )}
      aria-hidden={!show}
      data-testid="mobile-buy-bar"
    >
      <div className="flex items-center justify-between gap-3">
        <span className="min-w-0">
          <span className="block truncate text-sm font-medium">{name}</span>
          {priceLabel ? <span className="block text-sm text-ember tabular-nums">{priceLabel}</span> : null}
        </span>
        <button
          type="button"
          tabIndex={show ? 0 : -1}
          onClick={() =>
            window.scrollTo({ top: 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" })
          }
          className="min-h-11 shrink-0 rounded-[2px] bg-ember px-5 text-[0.72rem] font-semibold tracking-[0.14em] text-ink uppercase"
        >
          {t("cta")}
        </button>
      </div>
    </div>
  )
}

"use client"

import { useTranslations } from "next-intl"
import { useEffect, useState } from "react"
import { FAVORITES_EVENT, readFavorites, toggleFavorite, type FavoriteItem } from "@/lib/favorites"
import { cn } from "@/lib/utils"

/** Kalp düğmesi: ürünü favorilere ekler / çıkarır (DECISIONS #096) */
export function FavoriteButton({ item, className, withLabel = false }: { item: FavoriteItem; className?: string; withLabel?: boolean }) {
  const t = useTranslations("shop.favorites")
  const [on, setOn] = useState(false)
  useEffect(() => {
    const sync = () => setOn(readFavorites().some((f) => f.handle === item.handle))
    sync()
    window.addEventListener(FAVORITES_EVENT, sync)
    return () => window.removeEventListener(FAVORITES_EVENT, sync)
  }, [item.handle])

  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={on ? t("remove", { name: item.title }) : t("add", { name: item.title })}
      onClick={(e) => {
        e.preventDefault()
        e.stopPropagation()
        setOn(toggleFavorite(item))
      }}
      className={cn("inline-flex min-h-11 min-w-11 items-center justify-center gap-2 text-chalk/85 hover:text-chalk", className)}
      data-testid="favorite-button"
    >
      <svg viewBox="0 0 24 24" className={cn("size-5 transition-transform", on && "scale-110")} fill={on ? "var(--color-ember)" : "none"} stroke={on ? "var(--color-ember)" : "currentColor"} strokeWidth="1.8" aria-hidden="true">
        <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z" strokeLinejoin="round" />
      </svg>
      {withLabel ? <span className="text-sm">{on ? t("saved") : t("save")}</span> : null}
    </button>
  )
}

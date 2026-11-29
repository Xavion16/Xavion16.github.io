"use client"

import { useLocale, useTranslations } from "next-intl"
import Image from "next/image"
import { useEffect, useState } from "react"
import { buttonClass } from "@/components/ui/button"
import { Link } from "@/i18n/navigation"
import { FAVORITES_EVENT, readFavorites, type FavoriteItem } from "@/lib/favorites"
import { FavoriteButton } from "./favorite-button"

export function FavoritesList() {
  const t = useTranslations("shop.favorites")
  const locale = useLocale()
  const [items, setItems] = useState<FavoriteItem[] | null>(null)
  useEffect(() => {
    const sync = () => setItems(readFavorites())
    sync()
    window.addEventListener(FAVORITES_EVENT, sync)
    return () => window.removeEventListener(FAVORITES_EVENT, sync)
  }, [])
  const money = (n: number) =>
    new Intl.NumberFormat(locale === "tr" ? "tr-TR" : "en-GB", { style: "currency", currency: "TRY", maximumFractionDigits: 0 }).format(n)

  if (items === null) return null
  if (!items.length) {
    return (
      <div className="mt-10">
        <p className="text-lg text-smoke">{t("empty")}</p>
        <Link href="/koleksiyon" className={buttonClass({ size: "lg", className: "mt-6" })}>
          {t("emptyCta")}
        </Link>
      </div>
    )
  }
  return (
    <ul className="mt-10 grid gap-x-5 gap-y-10 sm:grid-cols-2 lg:grid-cols-4" data-testid="favorites-list">
      {items.map((f) => (
        <li key={f.handle} className="relative">
          <Link href={{ pathname: "/urun/[slug]", params: { slug: f.handle } }} className="group block">
            <span className="relative block aspect-[4/5] overflow-hidden rounded-[4px] bg-void">
              {f.image ? (
                <Image src={f.image} alt="" fill sizes="(min-width:1024px) 25vw, 50vw" className="object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
              ) : null}
            </span>
            <span className="mt-3 block font-medium">{f.title}</span>
            {f.price != null ? <span className="block text-sm text-smoke tabular-nums">{money(f.price)}</span> : null}
          </Link>
          <FavoriteButton item={f} className="absolute top-2 right-2 rounded-full bg-void/70 backdrop-blur" />
        </li>
      ))}
    </ul>
  )
}

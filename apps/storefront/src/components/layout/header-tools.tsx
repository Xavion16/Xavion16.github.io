"use client"

import { useLocale, useTranslations } from "next-intl"
import Image from "next/image"
import { useEffect, useMemo, useRef, useState } from "react"
import { buttonClass } from "@/components/ui/button"
import { Link } from "@/i18n/navigation"
import { FAVORITES_EVENT, readFavorites } from "@/lib/favorites"
import { STATIC_CART_ADDED_EVENT } from "@/lib/static/cart"

export type IndexItem = { handle: string; title: string; categoryName: string; image: string | null; price: number | null; variants: string[]; category: string }

const fold = (s: string) =>
  s
    .toLocaleLowerCase("tr")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/ı/g, "i")

function useMoney() {
  const locale = useLocale()
  return (n: number) => new Intl.NumberFormat(locale === "tr" ? "tr-TR" : "en-GB", { style: "currency", currency: "TRY", maximumFractionDigits: 0 }).format(n)
}

/** Üst çubuk araçları (DECISIONS #096): arama, favoriler sayacı ve sepete ekleme çekmecesi */
export function HeaderTools({ index }: { index: IndexItem[] }) {
  return (
    <>
      <SearchButton index={index} />
      <FavoritesLink />
      <CartDrawer index={index} />
    </>
  )
}

function SearchButton({ index }: { index: IndexItem[] }) {
  const t = useTranslations("shop.search")
  const money = useMoney()
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState("")
  const dialog = useRef<HTMLDialogElement>(null)
  const results = useMemo(() => {
    const term = fold(q.trim())
    if (!term) return []
    return index.filter((p) => fold(`${p.title} ${p.categoryName}`).includes(term)).slice(0, 8)
  }, [q, index])

  useEffect(() => {
    const d = dialog.current
    if (!d) return
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
  }, [open])

  return (
    <>
      <button type="button" aria-label={t("open")} onClick={() => setOpen(true)} className="grid size-11 place-items-center text-chalk/85 hover:text-chalk" data-testid="search-open">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="size-5" aria-hidden="true">
          <circle cx="11" cy="11" r="6.5" />
          <path d="m16 16 4.5 4.5" strokeLinecap="round" />
        </svg>
      </button>
      <dialog
        ref={dialog}
        onClose={() => setOpen(false)}
        onClick={(e) => e.target === dialog.current && setOpen(false)}
        aria-label={t("title")}
        className="glass mx-auto mt-[10vh] w-[min(640px,calc(100%-2rem))] rounded-[4px] p-0 text-chalk backdrop:bg-void/70 backdrop:backdrop-blur-sm"
      >
        <div className="p-4 sm:p-6">
          <label htmlFor="site-search" className="sr-only">
            {t("title")}
          </label>
          <div className="flex items-center gap-3 border-b border-chalk/20 pb-3">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="size-5 text-ember" aria-hidden="true">
              <circle cx="11" cy="11" r="6.5" />
              <path d="m16 16 4.5 4.5" strokeLinecap="round" />
            </svg>
            <input
              id="site-search"
              autoFocus
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={t("placeholder")}
              autoComplete="off"
              className="min-h-11 flex-1 bg-transparent text-lg outline-none placeholder:text-smoke"
              data-testid="search-input"
            />
            <button type="button" onClick={() => setOpen(false)} className="text-sm text-smoke underline underline-offset-4 hover:text-chalk">
              {t("close")}
            </button>
          </div>
          <ul className="mt-3 max-h-[55vh] overflow-y-auto" aria-live="polite" data-testid="search-results">
            {q.trim() && !results.length ? <li className="py-6 text-center text-smoke">{t("none", { q })}</li> : null}
            {results.map((p) => (
              <li key={p.handle}>
                <Link
                  href={{ pathname: "/urun/[slug]", params: { slug: p.handle } }}
                  onClick={() => setOpen(false)}
                  className="grid grid-cols-[3rem_1fr_auto] items-center gap-3 rounded-[2px] px-2 py-2 hover:bg-chalk/5"
                >
                  <span className="relative block aspect-[4/5] overflow-hidden rounded-[2px] bg-void">
                    {p.image ? <Image src={p.image} alt="" fill sizes="48px" className="object-cover" /> : null}
                  </span>
                  <span>
                    <span className="block font-medium">{p.title}</span>
                    <span className="block text-xs text-smoke">{p.categoryName}</span>
                  </span>
                  <span className="text-sm tabular-nums">{p.price != null ? money(p.price) : ""}</span>
                </Link>
              </li>
            ))}
          </ul>
          {!q.trim() ? <p className="mt-2 text-xs text-smoke">{t("hint")}</p> : null}
        </div>
      </dialog>
    </>
  )
}

function FavoritesLink() {
  const t = useTranslations("shop.favorites")
  const [count, setCount] = useState(0)
  useEffect(() => {
    const sync = () => setCount(readFavorites().length)
    sync()
    window.addEventListener(FAVORITES_EVENT, sync)
    window.addEventListener("storage", sync)
    return () => {
      window.removeEventListener(FAVORITES_EVENT, sync)
      window.removeEventListener("storage", sync)
    }
  }, [])
  return (
    <Link href="/favoriler" aria-label={t("linkCount", { count })} className="relative grid size-11 place-items-center text-chalk/85 hover:text-chalk">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="size-5" aria-hidden="true">
        <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z" strokeLinejoin="round" />
      </svg>
      {count > 0 ? (
        <span aria-hidden="true" className="absolute -top-0.5 -right-0.5 grid min-w-5 place-items-center rounded-full bg-ember px-1 text-[0.65rem] font-bold text-ink">
          {count}
        </span>
      ) : null}
    </Link>
  )
}

/** Sepete ekleyince sağdan açılan çekmece (yalnızca statik yayında sepet tarayıcıda) */
function CartDrawer({ index }: { index: IndexItem[] }) {
  const t = useTranslations("shop.drawer")
  const money = useMoney()
  const [added, setAdded] = useState<IndexItem | null>(null)
  const dialog = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const onAdded = (e: Event) => {
      const id = (e as CustomEvent<string>).detail
      const p = index.find((x) => x.variants.includes(id))
      if (p) setAdded(p)
    }
    window.addEventListener(STATIC_CART_ADDED_EVENT, onAdded)
    return () => window.removeEventListener(STATIC_CART_ADDED_EVENT, onAdded)
  }, [index])

  useEffect(() => {
    const d = dialog.current
    if (!d) return
    if (added && !d.open) d.showModal()
    if (!added && d.open) d.close()
  }, [added])

  const related = added ? index.filter((p) => p.category === added.category && p.handle !== added.handle).slice(0, 2) : []

  return (
    <dialog
      ref={dialog}
      onClose={() => setAdded(null)}
      onClick={(e) => e.target === dialog.current && setAdded(null)}
      aria-label={t("title")}
      className="glass fixed inset-y-0 right-0 left-auto m-0 h-full max-h-none w-[min(420px,100%)] rounded-none p-0 text-chalk backdrop:bg-void/60"
      data-testid="cart-drawer"
    >
      {added ? (
        <div className="flex h-full flex-col p-6">
          <div className="flex items-center justify-between">
            <p className="eyebrow text-ember">{t("title")}</p>
            <button type="button" onClick={() => setAdded(null)} className="text-sm text-smoke underline underline-offset-4 hover:text-chalk">
              {t("close")}
            </button>
          </div>
          <div className="mt-6 grid grid-cols-[5rem_1fr] items-center gap-4">
            <span className="relative block aspect-[4/5] overflow-hidden rounded-[2px] bg-void">
              {added.image ? <Image src={added.image} alt="" fill sizes="80px" className="object-cover" /> : null}
            </span>
            <span>
              <span className="block font-display text-2xl">{added.title}</span>
              <span className="mt-1 block text-sm text-smoke">{added.price != null ? money(added.price) : ""}</span>
            </span>
          </div>
          <div className="mt-6 grid gap-3">
            <Link href="/odeme" onClick={() => setAdded(null)} className={buttonClass({ size: "lg", className: "w-full" })}>
              {t("checkout")}
            </Link>
            <Link href="/sepet" onClick={() => setAdded(null)} className={buttonClass({ variant: "glass", size: "lg", className: "w-full" })}>
              {t("cart")}
            </Link>
          </div>
          {related.length ? (
            <div className="mt-10">
              <p className="text-xs font-medium tracking-[0.12em] text-smoke uppercase">{t("pairs")}</p>
              <ul className="mt-3 grid grid-cols-2 gap-3">
                {related.map((p) => (
                  <li key={p.handle}>
                    <Link href={{ pathname: "/urun/[slug]", params: { slug: p.handle } }} onClick={() => setAdded(null)} className="block">
                      <span className="relative block aspect-[4/5] overflow-hidden rounded-[2px] bg-void">
                        {p.image ? <Image src={p.image} alt="" fill sizes="180px" className="object-cover" /> : null}
                      </span>
                      <span className="mt-2 block text-sm">{p.title}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      ) : null}
    </dialog>
  )
}

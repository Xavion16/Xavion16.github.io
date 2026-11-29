import type { Metadata } from "next"
import { hasLocale } from "next-intl"
import { getTranslations, setRequestLocale } from "next-intl/server"
import { notFound } from "next/navigation"
import { FavoritesList } from "@/components/shop/favorites-list"
import { routing } from "@/i18n/routing"

type Props = { params: Promise<{ locale: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale: hasLocale(routing.locales, locale) ? locale : "tr", namespace: "shop.favorites" })
  return { title: t("title"), robots: { index: false, follow: false } }
}

/** Favoriler sayfası (DECISIONS #098): liste tarayıcıda saklanır. */
export default async function FavoritesPage({ params }: Props) {
  const { locale } = await params
  if (!hasLocale(routing.locales, locale)) notFound()
  setRequestLocale(locale)
  const t = await getTranslations("shop.favorites")
  return (
    <div className="mx-auto max-w-[1440px] px-4 py-16 sm:px-8">
      <h1 className="condensed text-headline">{t("title")}</h1>
      <p className="mt-3 max-w-xl text-smoke">{t("lead")}</p>
      <FavoritesList />
    </div>
  )
}

import type { Metadata } from "next"
import { hasLocale } from "next-intl"
import { getTranslations, setRequestLocale } from "next-intl/server"
import { notFound } from "next/navigation"
import { CategoryScene, type SceneChapter } from "@/components/shop/category-scene"
import { CollectionView } from "@/components/shop/collection-view"
import { routing } from "@/i18n/routing"
import { isCategoryKey } from "@/lib/category-style"
import { isGroupKey } from "@/lib/site"
import { localizedAlternates } from "@/lib/metadata"

type Props = PageProps<"/[locale]/koleksiyon/[kategori]">

/** Kategori → kaydırma sahnesi kareleri (DECISIONS #097) */
const SCENES: Record<string, { key: "topuklu" | "kislik-bot" | "klasik"; frames: string[] }> = {
  topuklu: { key: "topuklu", frames: [1, 2, 3, 4].map((i) => `/scenes/scene-topuklu-${i}.webp`) },
  "kislik-bot": { key: "kislik-bot", frames: [1, 2, 3].map((i) => `/scenes/scene-kislik-bot-${i}.webp`) },
  klasik: { key: "klasik", frames: [1, 2].map((i) => `/scenes/scene-klasik-${i}.webp`) },
  erkek: { key: "klasik", frames: [1, 2].map((i) => `/scenes/scene-klasik-${i}.webp`) },
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, kategori } = await params
  if (!hasLocale(routing.locales, locale) || !(isCategoryKey(kategori) || isGroupKey(kategori))) return {}
  const t = await getTranslations({ locale, namespace: isGroupKey(kategori) ? "shop.collection.groups" : "home.categories.items" })
  return {
    title: t(`${kategori}.name`),
    description: t(`${kategori}.manifesto`),
    alternates: localizedAlternates(
      { pathname: "/koleksiyon/[kategori]", params: { kategori } },
      locale,
    ),
  }
}

export default async function CategoryPage({ params, searchParams }: Props) {
  const { locale, kategori } = await params
  if (!hasLocale(routing.locales, locale) || !(isCategoryKey(kategori) || isGroupKey(kategori))) notFound()
  setRequestLocale(locale)
  const sp = await searchParams
  const one = (v: string | string[] | undefined) => (typeof v === "string" ? v : undefined)
  const scene = SCENES[kategori]
  const ts = await getTranslations("shop.scenes")
  return (
    <>
      <CollectionView
        categoryHandle={kategori}
        filters={{ numara: one(sp.numara), genislik: one(sp.genislik), uyum: one(sp.uyum) }}
      />
      {scene ? (
        <CategoryScene
          frames={scene.frames}
          chapters={ts.raw(`${scene.key}.chapters`) as SceneChapter[]}
          label={ts(`${scene.key}.label`)}
          note={ts("note")}
        />
      ) : null}
    </>
  )
}

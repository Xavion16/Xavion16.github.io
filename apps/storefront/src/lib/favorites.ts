/** Favoriler (DECISIONS #096): yalnızca tarayıcıda saklanır, hesaba bağlı değildir. */
export type FavoriteItem = { handle: string; title: string; image: string | null; price: number | null }
export const FAVORITES_KEY = "arion-favorites"
export const FAVORITES_EVENT = "arion-favorites-change"

export function readFavorites(): FavoriteItem[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(FAVORITES_KEY) ?? "[]")
    return Array.isArray(parsed) ? parsed.filter((f): f is FavoriteItem => typeof f?.handle === "string" && typeof f?.title === "string") : []
  } catch {
    return []
  }
}

export function toggleFavorite(item: FavoriteItem): boolean {
  const list = readFavorites()
  const exists = list.some((f) => f.handle === item.handle)
  const next = exists ? list.filter((f) => f.handle !== item.handle) : [item, ...list]
  try {
    localStorage.setItem(FAVORITES_KEY, JSON.stringify(next))
  } catch {
    /* depolama kapalı */
  }
  window.dispatchEvent(new Event(FAVORITES_EVENT))
  return !exists
}

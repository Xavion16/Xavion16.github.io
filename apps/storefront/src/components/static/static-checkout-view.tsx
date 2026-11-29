"use client"

import { useTranslations } from "next-intl"
import { useState, type ReactNode } from "react"
import { buttonClass } from "@/components/ui/button"
import { Link } from "@/i18n/navigation"
import { clearStaticCart } from "@/lib/static/cart"
import { writeDiscount } from "@/lib/static/discount"
import { cn } from "@/lib/utils"
import { DiscountBox, OrderSummary, subtotalOf, useDiscount, useMoney, useStaticLines, type StaticCatalog } from "./static-order"

type Step = 1 | 2 | 3
const SHIPPING = { standard: 0, express: 149 } as const
type Shipping = keyof typeof SHIPPING
/** Kargo firmaları: logo yok (CLAUDE.md: başka markaların logosu kullanılmaz), yalnızca ad ve kendi rozetimiz */
const CARRIERS = ["yurtici", "aras", "mng", "ptt"] as const
type Carrier = (typeof CARRIERS)[number]
const CARRIER_NAMES: Record<Carrier, string> = { yurtici: "Yurtiçi Kargo", aras: "Aras Kargo", mng: "MNG Kargo", ptt: "PTT Kargo" }
/** Kart programları ve demo taksit oranları (vade farkı, toplam üzerine) */
const CARD_PROGRAMS = ["Bonus", "World", "Maximum", "Axess", "CardFinans", "Paraf", "Bankkart Combo"] as const
const INSTALLMENTS: Array<{ n: number; rate: number }> = [
  { n: 1, rate: 0 },
  { n: 2, rate: 0 },
  { n: 3, rate: 0 },
  { n: 6, rate: 0.049 },
  { n: 9, rate: 0.089 },
  { n: 12, rate: 0.129 },
]
type Contact = { email: string; name: string; phone: string; address: string; city: string; district: string }

/**
 * Demo ödeme (DECISIONS #092): iletişim/adres → kargo → ödeme. Hiçbir bilgi saklanmaz ya da gönderilmez.
 * KART VERİSİ İSTENMEZ: ödeme adımında yalnızca sabit, salt-okunur bir test kartı gösterilir (CLAUDE.md).
 * Sözleşme onay kutuları boş başlar; ikisi de işaretlenmeden ödeme onaylanamaz.
 */
export function StaticCheckoutView({ catalog }: { catalog: StaticCatalog }) {
  const t = useTranslations("shop.staticCheckout")
  const money = useMoney()
  const lines = useStaticLines(catalog)
  const subtotal = subtotalOf(lines, catalog)
  const d = useDiscount(subtotal)
  const [step, setStep] = useState<Step>(1)
  const [contact, setContact] = useState<Contact>({ email: "", name: "", phone: "", address: "", city: "", district: "" })
  const [shipping, setShipping] = useState<Shipping>("standard")
  const [carrier, setCarrier] = useState<Carrier>("yurtici")
  const [program, setProgram] = useState<string>(CARD_PROGRAMS[0])
  const [inst, setInst] = useState(1)
  const [accepted, setAccepted] = useState({ preContract: false, distance: false })
  const [orderNo, setOrderNo] = useState<string | null>(null)
  const [paying, setPaying] = useState(false)

  if (orderNo) {
    return (
      <div className="glass mt-10 max-w-2xl rounded-[4px] p-6 sm:p-8" role="status" data-testid="static-order-done">
        <p className="eyebrow text-ember">{t("done.eyebrow")}</p>
        <p className="mt-3 font-display text-4xl italic">{t("done.title")}</p>
        <p className="mt-4 leading-relaxed text-smoke">{t("done.body", { name: contact.name.split(" ")[0] ?? "", email: contact.email })}</p>
        <p className="mt-2 text-sm text-smoke">{t("done.carrier", { carrier: CARRIER_NAMES[carrier] })}</p>
        <p className="mt-6 text-sm">
          {t("done.orderNo")} <span className="font-medium text-ember tabular-nums">{orderNo}</span>
        </p>
        <Link href="/koleksiyon" className={buttonClass({ size: "lg", className: "mt-8" })}>
          {t("done.continue")}
        </Link>
      </div>
    )
  }

  if (!lines.length) {
    return (
      <div className="mt-10">
        <p className="text-lg text-smoke">{t("empty")}</p>
        <Link href="/koleksiyon" className={buttonClass({ size: "lg", className: "mt-6" })}>
          {t("emptyCta")}
        </Link>
      </div>
    )
  }

  const shippingCost = SHIPPING[shipping]
  const base = Math.max(0, subtotal - d.amount) + shippingCost
  const rate = INSTALLMENTS.find((x) => x.n === inst)?.rate ?? 0
  const total = Math.round(base * (1 + rate))
  const field = "mt-1 min-h-11 w-full rounded-[2px] border border-chalk/20 bg-carbon px-3 text-sm tracking-normal text-chalk normal-case"

  return (
    <div className="mt-10 grid gap-10 lg:grid-cols-[1.5fr_1fr]">
      <div>
        {/* Adım göstergesi */}
        <ol className="mb-8 flex gap-6 border-b border-chalk/15 text-[0.72rem] font-medium tracking-[0.14em] uppercase" aria-label={t("stepsLabel")}>
          {([1, 2, 3] as const).map((s) => (
            <li
              key={s}
              aria-current={step === s ? "step" : undefined}
              className={cn("-mb-px border-b-2 pb-3", step === s ? "border-ember text-chalk" : step > s ? "border-transparent text-chalk/70" : "border-transparent text-chalk/40")}
            >
              {s}. {t(`steps.${s}`)}
            </li>
          ))}
        </ol>

        {step === 1 ? (
          <form
            className="grid gap-4 sm:grid-cols-2"
            onSubmit={(e) => {
              e.preventDefault()
              setStep(2)
            }}
            data-testid="step-contact"
          >
            <Field label={t("fields.email")} className="sm:col-span-2">
              <input type="email" required autoComplete="email" value={contact.email} onChange={(e) => setContact({ ...contact, email: e.target.value })} className={field} />
            </Field>
            <Field label={t("fields.name")}>
              <input required minLength={3} autoComplete="name" value={contact.name} onChange={(e) => setContact({ ...contact, name: e.target.value })} className={field} />
            </Field>
            <Field label={t("fields.phone")}>
              <input type="tel" required pattern="[0-9 +()-]{10,}" autoComplete="tel" value={contact.phone} onChange={(e) => setContact({ ...contact, phone: e.target.value })} className={field} />
            </Field>
            <Field label={t("fields.address")} className="sm:col-span-2">
              <input required minLength={8} autoComplete="street-address" value={contact.address} onChange={(e) => setContact({ ...contact, address: e.target.value })} className={field} />
            </Field>
            <Field label={t("fields.city")}>
              <input required autoComplete="address-level1" value={contact.city} onChange={(e) => setContact({ ...contact, city: e.target.value })} className={field} />
            </Field>
            <Field label={t("fields.district")}>
              <input required autoComplete="address-level2" value={contact.district} onChange={(e) => setContact({ ...contact, district: e.target.value })} className={field} />
            </Field>
            <p className="text-xs text-smoke sm:col-span-2">{t("privacy")}</p>
            <div className="sm:col-span-2">
              <button type="submit" className={buttonClass({ size: "lg" })}>
                {t("next")}
              </button>
            </div>
          </form>
        ) : null}

        {step === 2 ? (
          <form
            onSubmit={(e) => {
              e.preventDefault()
              setStep(3)
            }}
            data-testid="step-shipping"
          >
            <fieldset className="space-y-3">
              <legend className="sr-only">{t("steps.2")}</legend>
              {(Object.keys(SHIPPING) as Shipping[]).map((s) => (
                <label key={s} className={cn("flex cursor-pointer items-center justify-between gap-4 rounded-[4px] border p-4", shipping === s ? "border-ember" : "border-chalk/20 hover:border-chalk/40")}>
                  <span className="flex items-center gap-3">
                    <input type="radio" name="shipping" value={s} checked={shipping === s} onChange={() => setShipping(s)} className="size-4 accent-[var(--color-ember)]" />
                    <span>
                      <span className="block font-medium">{t(`shipping.${s}.title`)}</span>
                      <span className="block text-sm text-smoke">{t(`shipping.${s}.eta`)}</span>
                    </span>
                  </span>
                  <span className="tabular-nums">{SHIPPING[s] ? money(SHIPPING[s]) : t("free")}</span>
                </label>
              ))}
            </fieldset>
            <fieldset className="mt-6">
              <legend className="text-xs font-medium tracking-[0.12em] text-smoke uppercase">{t("carrier.title")}</legend>
              <div className="mt-3 grid gap-3 sm:grid-cols-2" data-testid="carriers">
                {CARRIERS.map((c) => (
                  <label key={c} className={cn("flex cursor-pointer items-center gap-3 rounded-[4px] border p-3 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-ember", carrier === c ? "border-ember" : "border-chalk/20 hover:border-chalk/40")}>
                    <input type="radio" name="carrier" value={c} checked={carrier === c} onChange={() => setCarrier(c)} className="sr-only" />
                    <span className="grid size-10 shrink-0 place-items-center rounded-full border border-ember/60 font-display text-sm text-ember" aria-hidden="true">
                      {CARRIER_NAMES[c].split(" ")[0]!.slice(0, 2)}
                    </span>
                    <span>
                      <span className="block text-sm font-medium">{CARRIER_NAMES[c]}</span>
                      <span className="block text-xs text-smoke">{t(`carrier.eta.${c}`)}</span>
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
            <p className="mt-4 text-sm text-smoke">{t("deliverTo", { name: contact.name, address: `${contact.address}, ${contact.district} / ${contact.city}` })}</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <button type="button" onClick={() => setStep(1)} className={buttonClass({ variant: "glass", size: "lg" })}>
                {t("back")}
              </button>
              <button type="submit" className={buttonClass({ size: "lg" })}>
                {t("next")}
              </button>
            </div>
          </form>
        ) : null}

        {step === 3 ? (
          <form
            onSubmit={(e) => {
              e.preventDefault()
              if (!accepted.preContract || !accepted.distance) return
              setPaying(true)
              window.setTimeout(() => {
                clearStaticCart()
                writeDiscount(null)
                setOrderNo(`ARN-DEMO-${Math.floor(100000 + Math.random() * 900000)}`)
              }, 900)
            }}
            data-testid="step-payment"
          >
            {/* Sabit test kartı: kullanıcıdan kart bilgisi ALINMAZ */}
            <div className="rounded-[4px] border border-chalk/20 p-5">
              <p className="eyebrow text-ember">{t("card.title")}</p>
              <div className="mt-4 rounded-[8px] bg-[linear-gradient(135deg,#2a2318,#0f0d0a)] p-5 text-chalk shadow-[inset_0_1px_0_rgb(255_255_255/0.15)]" aria-label={t("card.aria")} role="img">
                <p className="font-display text-xl tracking-[0.18em] tabular-nums">4242 4242 4242 4242</p>
                <p className="mt-4 flex justify-between text-xs tracking-[0.14em] text-chalk/70 uppercase">
                  <span>ARION DEMO</span>
                  <span>12 / 30</span>
                </p>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-smoke">{t("card.note")}</p>
            </div>

            <fieldset className="mt-6">
              <legend className="text-xs font-medium tracking-[0.12em] text-smoke uppercase">{t("installment.program")}</legend>
              <div className="mt-3 flex flex-wrap gap-2" data-testid="card-programs">
                {CARD_PROGRAMS.map((pg) => (
                  <label key={pg} className={cn("cursor-pointer rounded-[2px] border px-3 py-2 text-sm has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-ember", program === pg ? "border-ember text-chalk" : "border-chalk/20 text-smoke hover:border-chalk/40")}>
                    <input type="radio" name="program" value={pg} checked={program === pg} onChange={() => setProgram(pg)} className="sr-only" />
                    {pg}
                  </label>
                ))}
              </div>
            </fieldset>
            <fieldset className="mt-6">
              <legend className="text-xs font-medium tracking-[0.12em] text-smoke uppercase">{t("installment.title", { program })}</legend>
              <div className="mt-3 overflow-hidden rounded-[4px] border border-chalk/20" data-testid="installments">
                {INSTALLMENTS.map((x) => {
                  const tot = Math.round(base * (1 + x.rate))
                  return (
                    <label key={x.n} className={cn("flex cursor-pointer items-center justify-between gap-3 border-b border-chalk/10 px-4 py-3 text-sm last:border-b-0 has-[:focus-visible]:bg-chalk/5", inst === x.n && "bg-ember/10")}>
                      <span className="flex items-center gap-3">
                        <input type="radio" name="installment" value={x.n} checked={inst === x.n} onChange={() => setInst(x.n)} className="size-4 accent-[var(--color-ember)]" />
                        {x.n === 1 ? t("installment.single") : t("installment.count", { n: x.n, monthly: money(Math.round(tot / x.n)) })}
                      </span>
                      <span className="text-right tabular-nums">
                        {money(tot)}
                        <span className="block text-xs text-smoke">{x.rate ? t("installment.interest", { rate: (x.rate * 100).toFixed(1) }) : t("installment.noInterest")}</span>
                      </span>
                    </label>
                  )
                })}
              </div>
              <p className="mt-2 text-xs text-smoke">{t("installment.note")}</p>
            </fieldset>

            <div className="mt-6 space-y-3 text-sm">
              <label className="flex items-start gap-3">
                <input type="checkbox" checked={accepted.preContract} onChange={(e) => setAccepted({ ...accepted, preContract: e.target.checked })} className="mt-0.5 size-4 accent-[var(--color-ember)]" required />
                <span>
                  {t.rich("accept.preContract", {
                    link: (c: ReactNode) => (
                      <Link href="/yasal/on-bilgilendirme" className="underline underline-offset-4">
                        {c}
                      </Link>
                    ),
                  })}
                </span>
              </label>
              <label className="flex items-start gap-3">
                <input type="checkbox" checked={accepted.distance} onChange={(e) => setAccepted({ ...accepted, distance: e.target.checked })} className="mt-0.5 size-4 accent-[var(--color-ember)]" required />
                <span>
                  {t.rich("accept.distance", {
                    link: (c: ReactNode) => (
                      <Link href="/yasal/mesafeli-satis" className="underline underline-offset-4">
                        {c}
                      </Link>
                    ),
                  })}
                </span>
              </label>
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <button type="button" onClick={() => setStep(2)} className={buttonClass({ variant: "glass", size: "lg" })}>
                {t("back")}
              </button>
              <button type="submit" disabled={paying || !accepted.preContract || !accepted.distance} className={buttonClass({ size: "lg" })} data-testid="pay">
                {paying ? t("paying") : t("pay", { total: money(total) })}
              </button>
            </div>
          </form>
        ) : null}
      </div>

      <aside className="glass h-fit space-y-6 rounded-[4px] p-6 lg:sticky lg:top-24">
        <OrderSummary lines={lines} catalog={catalog} shipping={shippingCost} discount={d.amount} showLines />
        {inst > 1 ? (
          <p className="-mt-3 flex justify-between text-sm text-smoke" data-testid="installment-line">
            <span>{t("installment.summary", { n: inst, program })}</span>
            <span className="tabular-nums text-chalk">{money(total)}</span>
          </p>
        ) : null}
        <DiscountBox d={d} />
        <p className="text-xs leading-relaxed text-smoke">{t("demoNote")}</p>
      </aside>
    </div>
  )
}

function Field({ label, className, children }: { label: string; className?: string; children: ReactNode }) {
  return (
    <label className={cn("block text-xs font-medium tracking-[0.08em] text-smoke uppercase", className)}>
      {label}
      {children}
    </label>
  )
}

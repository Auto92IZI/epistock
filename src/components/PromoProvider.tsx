"use client"
import { createContext, useContext, useEffect, useState } from "react"
import type { PromoActive } from "@/lib/promo"

type Etat = { promo: PromoActive | null; pret: boolean }

const Ctx = createContext<Etat>({ promo: null, pret: false })

export function PromoProvider({ children }: { children: React.ReactNode }) {
  const [etat, setEtat] = useState<Etat>({ promo: null, pret: false })

  useEffect(() => {
    let annule = false
    fetch("/api/promo", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => { if (!annule) setEtat({ promo: d.promo ?? null, pret: true }) })
      .catch(() => { if (!annule) setEtat({ promo: null, pret: true }) })
    return () => { annule = true }
  }, [])

  return <Ctx.Provider value={etat}>{children}</Ctx.Provider>
}

export const usePromo = () => useContext(Ctx)

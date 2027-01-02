"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { usePromo } from "@/components/PromoProvider"

const DUREE_MASQUAGE_MS = 12 * 60 * 60 * 1000 // un visiteur qui ferme le popup ne le revoit pas avant 12 h

export default function PromoPopup() {
  const { promo, pret } = usePromo()
  const [ouvert, setOuvert] = useState(false)
  const cle = promo ? `promo-${promo.id}-fermee-at` : ""

  useEffect(() => {
    if (!pret || !promo) return

    const derniere = Number(localStorage.getItem(cle) || "0")
    if (derniere > 0 && Date.now() - derniere < DUREE_MASQUAGE_MS) return

    const introPresente = () => document.querySelector(".intro-overlay") !== null

    if (!introPresente()) {
      setOuvert(true)
      return
    }

    // Intro en cours : on surveille sa disparition
    let minuteur: number | undefined
    const observateur = new MutationObserver(() => {
      if (!introPresente()) {
        observateur.disconnect()
        minuteur = window.setTimeout(() => setOuvert(true), 400)
      }
    })
    observateur.observe(document.body, { childList: true, subtree: true })

    return () => {
      observateur.disconnect()
      if (minuteur) window.clearTimeout(minuteur)
    }
  }, [pret, promo?.id])

  const fermer = () => {
    setOuvert(false)
    if (cle) localStorage.setItem(cle, String(Date.now()))
  }

  if (!ouvert || !promo) return null

  const dateFin = new Date(promo.fin).toLocaleDateString("fr-FR", { day: "numeric", month: "long", timeZone: "Europe/Paris" })

  return (
    <div
      onClick={fermer}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={promo.nom}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-md overflow-hidden rounded-2xl bg-[#FFFDF7] shadow-2xl ring-2 ring-[#F2D98A]"
      >
        <button
          onClick={fermer}
          aria-label="Fermer la fenêtre"
          className="absolute right-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-black/65 text-xl font-bold text-white transition hover:bg-black"
        >
          ×
        </button>

        <Link href="/#univers" onClick={fermer} className="block">
          {promo.image ? (
            <img src={promo.image} alt={promo.nom} className="h-auto w-full object-cover" />
          ) : (
            <div className="p-10 text-center">
              {promo.reduction > 0 && (
                <p className="serif text-6xl font-semibold text-[#4F5D2A]">−{Math.round(promo.reduction)} %</p>
              )}
              <p className="serif mt-3 text-2xl font-semibold">{promo.nom}</p>
              <p className="mt-2 text-sm text-[#6b6a62]">Jusqu'au {dateFin}</p>
            </div>
          )}
        </Link>

        <div className="bg-[#2B2A26] p-4 text-center">
          <Link
            href="/#univers"
            onClick={fermer}
            className="inline-block w-full rounded-full bg-[#F2D98A] px-6 py-2.5 text-sm font-semibold text-[#2B2A26] transition hover:brightness-105"
          >
            {promo.bouton}
          </Link>
        </div>
      </div>
    </div>
  )
}

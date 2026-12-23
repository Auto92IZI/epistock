"use client"

import { useEffect, useState } from "react"
import Link from "next/link"

const CLE_FERMETURE = "promo-fetes-fermee-at"
const DUREE_MASQUAGE_MS = 30 * 60 * 1000

export default function PromoFetesPopup() {
  const [ouvert, setOuvert] = useState(false)

  useEffect(() => {
    const derniereFermeture = Number(localStorage.getItem(CLE_FERMETURE) || "0")
    if (derniereFermeture > 0 && Date.now() - derniereFermeture < DUREE_MASQUAGE_MS) {
      return
    }

    const introPresente = () => document.querySelector(".intro-overlay") !== null

    // Pas d'intro à l'écran : on ouvre tout de suite
    if (!introPresente()) {
      setOuvert(true)
      return
    }

    // Intro en cours : on surveille sa disparition (aucun événement à attendre, donc rien à rater)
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
  }, [])

  const fermerPopup = () => {
    setOuvert(false)
    localStorage.setItem(CLE_FERMETURE, String(Date.now()))
  }

  if (!ouvert) return null

  return (
    <div
      onClick={fermerPopup}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Offre fêtes de fin d'année -10%"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-md overflow-hidden rounded-2xl bg-[#FFFDF7] shadow-2xl ring-2 ring-[#F2D98A]"
      >
        <button
          onClick={fermerPopup}
          aria-label="Fermer la fenêtre"
          className="absolute right-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-black/65 text-xl font-bold text-white transition hover:bg-black"
        >
          ×
        </button>

        <Link href="/#univers" onClick={fermerPopup} className="block">
          <img
            src="/images/promo-fetes.png"
            alt="Alma Lusa vous souhaite de bonnes fêtes de fin d'année - Tous les produits du site sont à -10%"
            className="h-auto w-full object-cover"
          />
        </Link>

        <div className="bg-[#2B2A26] p-4 text-center">
          <Link
            href="/#univers"
            onClick={fermerPopup}
            className="inline-block w-full rounded-full bg-[#F2D98A] px-6 py-2.5 text-sm font-semibold text-[#2B2A26] transition hover:brightness-105"
          >
            Profiter des -10 % sur la boutique
          </Link>
        </div>
      </div>
    </div>
  )
}
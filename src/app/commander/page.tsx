"use client"
import { useEffect, useState } from "react"
import Link from "next/link"
import { Ligne, lirePanier, ecrirePanier } from "@/lib/panier"
import { formatEur, prixBarre, prixPromo } from "@/lib/promo"
import { usePromo } from "@/components/PromoProvider"

export default function Commande() {
  const { promo, pret } = usePromo()
  const [p, setP] = useState<Ligne[]>([])
  const [nom, setNom] = useState("")
  const [tel, setTel] = useState("")
  const [err, setErr] = useState("")
  const [envoi, setEnvoi] = useState(false)
  const [num, setNum] = useState<number | null>(null)

  useEffect(() => { setP(lirePanier()) }, [])

  const maj = (l: Ligne[]) => { setP(l); ecrirePanier(l) }

  // l.prix = prix normal ; la remise de la promotion en cours est calculée ici
  const totalRemise = p.reduce((t, l) => t + prixPromo(l.prix, promo) * l.quantite, 0)
  const totalAvant = p.reduce((t, l) => t + (prixBarre(l.prix, promo) ?? prixPromo(l.prix, promo)) * l.quantite, 0)
  const economie = Math.max(0, totalAvant - totalRemise)
  const remiseAffichee = !!promo && promo.reduction > 0

  async function valider() {
    setErr("")
    if (!nom.trim() || !tel.trim()) { setErr("Merci d'indiquer votre nom et votre téléphone."); return }
    setEnvoi(true)
    try {
      const r = await fetch("/api/commande", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clientNom: nom.trim(),
          clientTelephone: tel.trim(),
          dateRetrait: new Date().toISOString().split("T")[0],
          total: Number(totalRemise.toFixed(2)),
          lignes: p.map((l) => ({ produit_id: l.id, quantite: l.quantite, prix_unitaire: prixPromo(l.prix, promo) })),
        }),
      })
      const d = await r.json()
      if (!r.ok || !d.success) throw new Error(d.message || "Erreur lors de la commande.")
      ecrirePanier([]); setP([]); setNum(d.commandeId)
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Erreur lors de la commande.")
    } finally {
      setEnvoi(false)
    }
  }

  if (num) return (
    <main className="mx-auto max-w-xl px-5 py-20 text-center">
      <h1 className="serif text-4xl font-semibold">Merci !</h1>
      <p className="mt-4">Commande n°{num} bien reçue. Un message vous sera envoyé dès que votre commande sera prête.</p>
      <Link href="/" className="mt-8 inline-block underline">Retour à l'accueil</Link>
    </main>
  )

  if (!pret) return <main className="mx-auto max-w-2xl px-5 py-12"><p>Chargement…</p></main>

  return (
    <main className="mx-auto max-w-2xl px-5 py-12">
      <h1 className="serif text-4xl font-semibold">Ma commande</h1>
      {p.length === 0 ? (
        <p className="mt-6">Votre commande est vide. <Link href="/" className="underline">Découvrir nos produits</Link></p>
      ) : (
        <>
          <div className="mt-6 divide-y rounded-2xl border bg-white">
            {p.map((l) => {
              const prixUnit = prixPromo(l.prix, promo)
              const barre = prixBarre(l.prix, promo)
              return (
                <div key={l.id} className="flex items-center gap-3 p-4">
                  <div className="flex-1">
                    <p className="font-medium">{l.nom}</p>
                    <p className="text-sm text-[#6b6a62]">
                      {l.format} ·{" "}
                      <span className="font-medium text-[#2B2A26]">{formatEur(prixUnit)}</span>
                      {barre !== null && (
                        <span className="ml-1.5 text-xs text-[#8c8a80] line-through">{formatEur(barre)}</span>
                      )}
                    </p>
                  </div>
                  <input
                    type="number"
                    min={1}
                    value={l.quantite}
                    className="w-16 rounded border p-1 text-center"
                    onChange={(e) => maj(p.map((x) => x.id === l.id ? { ...x, quantite: Math.max(1, parseInt(e.target.value) || 1) } : x))}
                  />
                  <div className="w-24 text-right">
                    <p className="font-semibold">{formatEur(prixUnit * l.quantite)}</p>
                    {barre !== null && (
                      <p className="text-xs text-[#8c8a80] line-through">{formatEur(barre * l.quantite)}</p>
                    )}
                  </div>
                  <button onClick={() => maj(p.filter((x) => x.id !== l.id))} className="text-sm text-red-600">✕</button>
                </div>
              )
            })}
          </div>

          <div className="mt-4 space-y-1 rounded-2xl border bg-white p-4 text-right">
            {remiseAffichee && promo && (
              <>
                <p className="text-sm text-[#6b6a62]">
                  Sous-total avant remise : <span className="line-through">{formatEur(totalAvant)}</span>
                </p>
                <p className="text-sm font-medium text-emerald-700">
                  {promo.nom} (−{Math.round(promo.reduction)} %) : −{formatEur(economie)}
                </p>
              </>
            )}
            <p className="text-xl font-semibold">Total : {formatEur(totalRemise)}</p>
          </div>

          <div className="mt-8 space-y-3">
            <input value={nom} onChange={(e) => setNom(e.target.value)} placeholder="Nom et prénom" className="w-full rounded-lg border bg-white px-4 py-3" />
            <input value={tel} onChange={(e) => setTel(e.target.value)} placeholder="Téléphone" type="tel" className="w-full rounded-lg border bg-white px-4 py-3" />
            <p className="rounded-lg border bg-white p-3 text-sm text-[#5b5a53]">Un message vous sera envoyé dès que votre commande sera prête.</p>
            {err && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{err}</p>}
            <button onClick={valider} disabled={envoi} className="w-full rounded-full bg-[#2B2A26] px-5 py-3 font-medium text-white disabled:opacity-50">
              {envoi ? "Envoi..." : "Valider ma commande"}
            </button>
          </div>
        </>
      )}
    </main>
  )
}

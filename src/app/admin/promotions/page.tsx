"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { calculerPromoActive, type Promotion } from "@/lib/promo"

function fmt(iso: string) {
  return new Date(iso).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short", timeZone: "Europe/Paris" })
}

function versLocal(iso: string) {
  const d = new Date(iso)
  const p = (n: number) => String(n).padStart(2, "0")
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`
}

// Réduit l'image (1200 px max, JPEG) avant l'envoi
function compresser(fichier: File): Promise<File> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(fichier)
    const img = new Image()
    img.onload = () => {
      URL.revokeObjectURL(url)
      const max = 1200
      let { width, height } = img
      if (width > max || height > max) {
        const ratio = Math.min(max / width, max / height)
        width = Math.round(width * ratio)
        height = Math.round(height * ratio)
      }
      const canvas = document.createElement("canvas")
      canvas.width = width
      canvas.height = height
      const ctx = canvas.getContext("2d")
      if (!ctx) { reject(new Error("Compression impossible")); return }
      ctx.fillStyle = "#ffffff"
      ctx.fillRect(0, 0, width, height)
      ctx.drawImage(img, 0, 0, width, height)
      canvas.toBlob(
        (blob) => (blob ? resolve(new File([blob], "popup.jpg", { type: "image/jpeg" })) : reject(new Error("Compression impossible"))),
        "image/jpeg",
        0.9
      )
    }
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("Image illisible (JPEG ou PNG attendus).")) }
    img.src = url
  })
}

export default function PromotionsPage() {
  const [promos, setPromos] = useState<Promotion[]>([])
  const [chargement, setChargement] = useState(true)
  const [formOuvert, setFormOuvert] = useState(false)
  const [editId, setEditId] = useState<number | null>(null)
  const [nom, setNom] = useState("")
  const [debut, setDebut] = useState("")
  const [fin, setFin] = useState("")
  const [pct, setPct] = useState("")
  const [bouton, setBouton] = useState("")
  const [imageUrl, setImageUrl] = useState<string | null>(null)
  const [actif, setActif] = useState(true)
  const [enCours, setEnCours] = useState(false)
  const [photoEnCours, setPhotoEnCours] = useState(false)
  const [erreur, setErreur] = useState("")

  async function charger() {
    const res = await fetch("/api/admin/promotions")
    const data = await res.json()
    if (data.success) setPromos(data.promotions)
    setChargement(false)
  }

  useEffect(() => { charger() }, [])

  function ouvrirNouveau() {
    setEditId(null); setNom(""); setDebut(""); setFin(""); setPct(""); setBouton(""); setImageUrl(null); setActif(true)
    setErreur(""); setFormOuvert(true)
  }

  function ouvrirEdition(p: Promotion) {
    setEditId(p.id); setNom(p.nom); setDebut(versLocal(p.debut)); setFin(versLocal(p.fin))
    setPct(String(p.pourcentage).replace(".", ",")); setBouton(p.texte_bouton || ""); setImageUrl(p.image_popup_url); setActif(p.actif)
    setErreur(""); setFormOuvert(true)
  }

  async function envoyerImage(fichier: File) {
    setPhotoEnCours(true)
    setErreur("")
    try {
      const reduite = await compresser(fichier)
      const fd = new FormData()
      fd.append("fichier", reduite)
      const res = await fetch("/api/upload", { method: "POST", body: fd })
      const d = await res.json().catch(() => null)
      if (!res.ok || !d?.success) throw new Error(d?.message || `Envoi impossible (code ${res.status})`)
      setImageUrl(d.imageUrl)
    } catch (e) {
      setErreur(e instanceof Error ? e.message : "Erreur lors de l'envoi de l'image")
    } finally {
      setPhotoEnCours(false)
    }
  }

  async function enregistrer(e: React.FormEvent) {
    e.preventDefault()
    setErreur("")

    if (!debut || !fin) { setErreur("Renseigne les dates de début et de fin."); return }

    setEnCours(true)
    const res = await fetch(editId ? `/api/admin/promotions/${editId}` : "/api/admin/promotions", {
      method: editId ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        nom,
        debut: new Date(debut).toISOString(),
        fin: new Date(fin).toISOString(),
        pourcentage: Number(pct.replace(",", ".")),
        texte_bouton: bouton,
        image_popup_url: imageUrl,
        actif,
      }),
    })
    const d = await res.json()
    setEnCours(false)

    if (d.success) {
      setFormOuvert(false)
      charger()
    } else {
      setErreur(d.message || "Erreur lors de l'enregistrement")
    }
  }

  async function basculer(p: Promotion) {
    const res = await fetch(`/api/admin/promotions/${p.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ actif: !p.actif }),
    })
    const d = await res.json()
    if (d.success) setPromos((a) => a.map((x) => (x.id === p.id ? { ...x, actif: !p.actif } : x)))
    else alert(d.message || "Erreur lors de la mise à jour")
  }

  async function supprimer(p: Promotion) {
    if (!window.confirm(`Supprimer la promotion « ${p.nom} » ?`)) return
    const res = await fetch(`/api/admin/promotions/${p.id}`, { method: "DELETE" })
    const d = await res.json()
    if (d.success) setPromos((a) => a.filter((x) => x.id !== p.id))
    else alert(d.message || "Erreur lors de la suppression")
  }

  const maintenant = Date.now()

  function statut(p: Promotion) {
    if (!p.actif) return { texte: "Désactivée", classe: "bg-gray-200 text-gray-700" }
    if (maintenant < Date.parse(p.debut)) return { texte: "À venir", classe: "bg-blue-100 text-blue-800" }
    if (maintenant >= Date.parse(p.fin)) return { texte: "Terminée", classe: "bg-gray-100 text-gray-500" }
    return { texte: "En cours", classe: "bg-green-100 text-green-800" }
  }

  function conseils(p: Promotion) {
    const notes: string[] = []
    const d = Date.parse(p.debut)
    const f = Date.parse(p.fin)

    if (p.nom.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().includes("solde")) {
      notes.push("Le mot « soldes » est réservé aux périodes légales (cet hiver : du 6 janvier au 2 février 2027). Hors de ces dates, écris plutôt « promotion » ou « offre ».")
    }

    const chevauche = promos.filter((x) => x.id !== p.id && x.actif && Date.parse(x.debut) < f && Date.parse(x.fin) > d)
    if (p.actif && chevauche.length > 0) {
      notes.push(`Chevauche « ${chevauche.map((x) => x.nom).join(", ")} » : sur les dates communes, le pourcentage le plus élevé s'applique.`)
    }

    if (p.actif) {
      const r = calculerPromoActive(promos.map((x) => (x.id === p.id ? { ...x, actif: true } : x)), d + 1000)
      if (r && r.id === p.id) {
        if (r.reduction <= 0) {
          notes.push("Aucun prix barré ne sera affiché : cette remise n'est pas plus forte que celle pratiquée dans les 30 jours précédents.")
        } else if (r.tauxReference > 0) {
          notes.push(`Réduction annonçable : ${Math.round(r.reduction)} % (et non ${p.pourcentage} %), car le prix de référence est le prix normal −${r.tauxReference} % (promotion dans les 30 jours précédents). Pour annoncer la réduction complète, enchaîne les promotions sans interruption (la fin de l'une = le début de la suivante).`)
        } else {
          notes.push(`Réduction annonçable : ${Math.round(r.reduction)} % par rapport au prix normal.`)
        }
      }
    }
    return notes
  }

  if (chargement) return <div className="p-8">Chargement des promotions...</div>

  return (
    <main className="mx-auto max-w-3xl space-y-6 p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold">Promotions</h1>
        <div className="flex items-center gap-4">
          <Link href="/" className="text-sm text-gray-600 underline">Voir la boutique</Link>
          <Link href="/admin" className="text-sm text-blue-600 underline">Retour aux commandes</Link>
        </div>
      </div>

      <p className="text-sm text-gray-600">
        Chaque promotion s'applique à toute la boutique, automatiquement, entre ses dates de début et de fin : prix barrés, panier, commande, message client et popup.
      </p>

      {!formOuvert && (
        <button onClick={ouvrirNouveau} className="rounded bg-blue-600 px-4 py-2 text-white">+ Nouvelle promotion</button>
      )}

      {formOuvert && (
        <form onSubmit={enregistrer} className="space-y-3 rounded-xl border p-4 shadow-sm">
          <h2 className="text-lg font-semibold">{editId ? "Modifier la promotion" : "Nouvelle promotion"}</h2>

          <input value={nom} onChange={(e) => setNom(e.target.value)} placeholder="Nom (ex. Épiphanie, Promotion d'été)" className="w-full rounded border p-2" required />

          <div className="flex flex-wrap gap-3">
            <label className="text-sm">
              Début
              <input type="datetime-local" value={debut} onChange={(e) => setDebut(e.target.value)} className="mt-1 block rounded border p-2" required />
            </label>
            <label className="text-sm">
              Fin (mets 23:59 pour finir à la fin de la journée)
              <input type="datetime-local" value={fin} onChange={(e) => setFin(e.target.value)} className="mt-1 block rounded border p-2" required />
            </label>
            <label className="text-sm">
              Remise (%)
              <input value={pct} onChange={(e) => setPct(e.target.value)} inputMode="decimal" placeholder="10" className="mt-1 block w-24 rounded border p-2" required />
            </label>
          </div>

          <input value={bouton} onChange={(e) => setBouton(e.target.value)} placeholder="Texte du bouton du popup (facultatif)" className="w-full rounded border p-2" />

          <div className="space-y-2">
            <p className="text-sm font-medium">Image du popup (facultatif)</p>
            {imageUrl && <img src={imageUrl} alt="Aperçu du popup" className="max-h-48 rounded border" />}
            <div className="flex flex-wrap items-center gap-3 text-sm">
              <label className={`cursor-pointer text-blue-600 underline ${photoEnCours ? "pointer-events-none opacity-50" : ""}`}>
                {photoEnCours ? "Envoi en cours..." : imageUrl ? "Changer l'image" : "Choisir une image"}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  disabled={photoEnCours}
                  onChange={(e) => {
                    const f = e.target.files?.[0]
                    e.target.value = ""
                    if (f) envoyerImage(f)
                  }}
                />
              </label>
              {imageUrl && <button type="button" onClick={() => setImageUrl(null)} className="text-red-600 underline">Retirer</button>}
            </div>
            <p className="text-xs text-gray-500">Sans image, le popup affiche un modèle simple avec le nom et la remise.</p>
          </div>

          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={actif} onChange={(e) => setActif(e.target.checked)} />
            Promotion activée
          </label>

          {erreur && <p className="rounded bg-red-50 p-2 text-sm text-red-700">{erreur}</p>}

          <div className="flex gap-2">
            <button type="submit" disabled={enCours || photoEnCours} className="rounded bg-blue-600 px-4 py-2 text-white">
              {enCours ? "Enregistrement..." : "Enregistrer"}
            </button>
            <button type="button" onClick={() => setFormOuvert(false)} className="rounded bg-gray-200 px-4 py-2">Annuler</button>
          </div>
        </form>
      )}

      {promos.length === 0 && <p className="text-sm text-gray-500">Aucune promotion pour le moment.</p>}

      <div className="space-y-3">
        {promos.map((p) => {
          const s = statut(p)
          const notes = conseils(p)
          return (
            <div key={p.id} className="space-y-2 rounded-xl border p-4 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-semibold">
                  {p.nom} <span className="ml-1 text-lg text-red-600">−{p.pourcentage} %</span>
                </p>
                <span className={`rounded-full px-3 py-1 text-xs font-medium ${s.classe}`}>{s.texte}</span>
              </div>
              <p className="text-sm text-gray-600">Du {fmt(p.debut)} au {fmt(p.fin)}</p>

              {p.image_popup_url && <img src={p.image_popup_url} alt="" className="max-h-24 rounded border" />}

              {notes.map((n, i) => (
                <p key={i} className="rounded bg-amber-50 p-2 text-xs text-amber-900">ℹ️ {n}</p>
              ))}

              <div className="flex flex-wrap gap-3 text-sm">
                <button onClick={() => ouvrirEdition(p)} className="text-blue-600 underline">Modifier</button>
                <button onClick={() => basculer(p)} className="text-orange-600 underline">{p.actif ? "Désactiver" : "Activer"}</button>
                <button onClick={() => supprimer(p)} className="text-red-600 underline">Supprimer</button>
              </div>
            </div>
          )
        })}
      </div>
    </main>
  )
}

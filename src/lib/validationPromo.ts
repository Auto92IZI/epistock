export type DonneesPromo = {
  nom: string
  debut: string
  fin: string
  pourcentage: number
  image_popup_url: string | null
  texte_bouton: string | null
  actif: boolean
}

export function validerPromo(body: any, partiel: boolean): { donnees?: Partial<DonneesPromo>; erreur?: string } {
  const d: Partial<DonneesPromo> = {}

  if (!partiel || body.nom !== undefined) {
    const nom = String(body.nom || "").trim().slice(0, 100)
    if (!nom) return { erreur: "Le nom est obligatoire." }
    d.nom = nom
  }

  if (!partiel || body.debut !== undefined) {
    const t = Date.parse(body.debut)
    if (isNaN(t)) return { erreur: "Date de début invalide." }
    d.debut = new Date(t).toISOString()
  }

  if (!partiel || body.fin !== undefined) {
    const t = Date.parse(body.fin)
    if (isNaN(t)) return { erreur: "Date de fin invalide." }
    d.fin = new Date(t).toISOString()
  }

  if (!partiel || body.pourcentage !== undefined) {
    const p = Number(body.pourcentage)
    if (!(p > 0 && p <= 90)) return { erreur: "Le pourcentage doit être compris entre 1 et 90." }
    d.pourcentage = Math.round(p * 10) / 10
  }

  if (body.texte_bouton !== undefined) {
    d.texte_bouton = String(body.texte_bouton || "").trim().slice(0, 60) || null
  }

  if (body.image_popup_url !== undefined) {
    const v = body.image_popup_url
    if (!v) {
      d.image_popup_url = null
    } else {
      const prefixe = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/products/`
      if (typeof v !== "string" || !v.startsWith(prefixe)) return { erreur: "Adresse d'image invalide." }
      d.image_popup_url = v
    }
  }

  if (typeof body.actif === "boolean") d.actif = body.actif

  if (d.debut && d.fin && Date.parse(d.fin) <= Date.parse(d.debut)) {
    return { erreur: "La fin doit être postérieure au début." }
  }

  return { donnees: d }
}

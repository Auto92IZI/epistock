export type Promotion = {
  id: number
  nom: string
  debut: string
  fin: string
  pourcentage: number
  image_popup_url: string | null
  texte_bouton: string | null
  actif: boolean
}

export type PromoActive = {
  id: number
  nom: string
  pourcentage: number // remise réellement appliquée sur le prix catalogue (en %)
  tauxReference: number // remise déjà pratiquée pendant la période de référence (en %, 0 = prix catalogue)
  reduction: number // réduction annonçable par rapport au prix de référence (en %, 0 = pas de prix barré)
  image: string | null
  bouton: string
  fin: string
}

export const formatEur = (n: number) => `${Number(n).toFixed(2).replace(".", ",")} €`

const JOUR = 24 * 3600 * 1000
const TOLERANCE = 60 * 1000 // deux périodes qui s'enchaînent à la minute près sont considérées comme continues

export function calculerPromoActive(promos: Promotion[], maintenant: number): PromoActive | null {
  const debut = (p: Promotion) => Date.parse(p.debut)
  const fin = (p: Promotion) => Date.parse(p.fin)
  const valides = promos.filter((p) => p.actif && !isNaN(debut(p)) && !isNaN(fin(p)))

  const enCours = valides.filter((p) => debut(p) <= maintenant && maintenant < fin(p))
  if (enCours.length === 0) return null

  // Si plusieurs promotions se chevauchent, la plus forte s'applique
  const principale = enCours.reduce((a, b) => (Number(b.pourcentage) > Number(a.pourcentage) ? b : a))
  const d = Number(principale.pourcentage) / 100

  // Début de la période continue de réduction (réductions successives = même prix de référence)
  let debutPeriode = Math.min(...enCours.map(debut))
  let modifie = true
  while (modifie) {
    modifie = false
    for (const p of valides) {
      if (debut(p) < debutPeriode && fin(p) >= debutPeriode - TOLERANCE) {
        debutPeriode = debut(p)
        modifie = true
      }
    }
  }

  // Prix de référence : le plus bas pratiqué dans les 30 jours précédant la période
  const debutFenetre = debutPeriode - 30 * JOUR
  let r = 0
  for (const p of valides) {
    if (debut(p) < debutPeriode && fin(p) > debutFenetre) {
      r = Math.max(r, Number(p.pourcentage) / 100)
    }
  }

  const reduction = d > r ? ((d - r) / (1 - r)) * 100 : 0

  return {
    id: principale.id,
    nom: principale.nom,
    pourcentage: Math.round(d * 1000) / 10,
    tauxReference: Math.round(r * 1000) / 10,
    reduction: Math.round(reduction * 10) / 10,
    image: principale.image_popup_url,
    bouton: principale.texte_bouton || "Profiter de l'offre",
    fin: principale.fin,
  }
}

export function prixPromo(base: number, promo: PromoActive | null) {
  const d = promo ? promo.pourcentage / 100 : 0
  return Math.round(base * (1 - d) * 100) / 100
}

// Prix à barrer (prix de référence) ; null si aucune réduction réelle n'est annonçable
export function prixBarre(base: number, promo: PromoActive | null): number | null {
  if (!promo || promo.reduction <= 0) return null
  return Math.round(base * (1 - promo.tauxReference / 100) * 100) / 100
}

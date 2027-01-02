import { supabaseAdmin } from "@/lib/supabaseAdmin"
import { calculerPromoActive, type Promotion, type PromoActive } from "@/lib/promo"

export async function chargerPromotions(): Promise<Promotion[]> {
  const { data, error } = await supabaseAdmin.from("Promotions").select("*")
  if (error) {
    console.log("ERREUR CHARGEMENT PROMOTIONS :", error.message)
    return []
  }
  return (data || []) as Promotion[]
}

export async function promoActuelle(): Promise<PromoActive | null> {
  return calculerPromoActive(await chargerPromotions(), Date.now())
}

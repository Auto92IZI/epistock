import { NextResponse } from "next/server"
import { promoActuelle } from "@/lib/promoServeur"

export const dynamic = "force-dynamic"

export async function GET() {
  const promo = await promoActuelle()
  return NextResponse.json({ promo }, { headers: { "Cache-Control": "no-store" } })
}

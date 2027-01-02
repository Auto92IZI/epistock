import { NextResponse } from "next/server"
import { supabaseAdmin } from "@/lib/supabaseAdmin"
import { validerPromo } from "@/lib/validationPromo"

export async function GET() {
  try {
    const { data, error } = await supabaseAdmin.from("Promotions").select("*").order("debut", { ascending: false })
    if (error) throw new Error(error.message)
    return NextResponse.json({ success: true, promotions: data })
  } catch (error) {
    return NextResponse.json(
      { success: false, message: error instanceof Error ? error.message : "Erreur inconnue" },
      { status: 500 }
    )
  }
}

export async function POST(request: Request) {
  try {
    const { donnees, erreur } = validerPromo(await request.json(), false)
    if (erreur) return NextResponse.json({ success: false, message: erreur }, { status: 400 })

    const { data, error } = await supabaseAdmin.from("Promotions").insert(donnees).select().single()
    if (error) throw new Error(error.message)

    return NextResponse.json({ success: true, promotion: data })
  } catch (error) {
    return NextResponse.json(
      { success: false, message: error instanceof Error ? error.message : "Erreur inconnue" },
      { status: 500 }
    )
  }
}

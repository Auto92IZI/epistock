import { NextResponse } from "next/server"
import { supabaseAdmin } from "@/lib/supabaseAdmin"
import { validerPromo } from "@/lib/validationPromo"

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const { donnees, erreur } = validerPromo(await request.json(), true)
    if (erreur) return NextResponse.json({ success: false, message: erreur }, { status: 400 })
    if (!donnees || Object.keys(donnees).length === 0) {
      return NextResponse.json({ success: false, message: "Rien à modifier" }, { status: 400 })
    }

    const { error } = await supabaseAdmin.from("Promotions").update(donnees).eq("id", id)
    if (error) throw new Error(error.message)

    return NextResponse.json({ success: true })
  } catch (error) {
    return NextResponse.json(
      { success: false, message: error instanceof Error ? error.message : "Erreur inconnue" },
      { status: 500 }
    )
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const { error } = await supabaseAdmin.from("Promotions").delete().eq("id", id)
    if (error) throw new Error(error.message)
    return NextResponse.json({ success: true })
  } catch (error) {
    return NextResponse.json(
      { success: false, message: error instanceof Error ? error.message : "Erreur inconnue" },
      { status: 500 }
    )
  }
}

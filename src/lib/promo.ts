export const TAUX_REMISE = 0.10 // 10 % de remise (mettre 0 pour désactiver)

export function appliquerRemise(prixInitial: number): number {
  const n = Number(prixInitial) || 0
  return Number((n * (1 - TAUX_REMISE)).toFixed(2))
}

export function aUneRemise(): boolean {
  return TAUX_REMISE > 0
}

export function formatEur(montant: number): string {
  return `${Number(montant).toFixed(2).replace(".", ",")} €`
}

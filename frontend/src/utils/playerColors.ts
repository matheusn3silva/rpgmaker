const PALETTE = [
  '#f87171', '#fb923c', '#facc15', '#4ade80',
  '#22d3ee', '#60a5fa', '#a78bfa', '#f472b6'
]

export function playerColor(userId: number): string {
  return PALETTE[userId % PALETTE.length]
}
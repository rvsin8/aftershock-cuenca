// Gate the street additions and their matching close-up as one unit.
// Padre Aguirre also has a direct line of sight across the flower market.
export function nearCarmen(p){
  return p.x>10&&p.d<105 || p.d< -30
}

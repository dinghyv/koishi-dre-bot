import * as misc from '../util/misc'
import zones from '../data/zones.json'

function get_madrazo_hit_location(): number {
  const loc = misc.get_seed_value() % 15n
  return Number(loc)
}

export function create_madrazo_hit_message(): string {
  const loc = get_madrazo_hit_location()
  const message = `- Possible Location: **#${loc + 1}**, **${zones.madrazo_hits[loc]}**`
  return message
}
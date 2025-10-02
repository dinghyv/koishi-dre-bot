import { SeedRandomNumberGenerator } from '../util/rng'
import * as misc from '../util/misc'
import * as tunables from '../util/tunables'
import zones from '../data/zones.json'

const DISABLED_LOCATION = 4

function get_gun_van_location(): number {
  let iVar0 = 0
  const rng = new SeedRandomNumberGenerator(misc.get_seed_value())
  iVar0 = rng.get_random_int_ranged(0n, 29n)
  while (iVar0 === DISABLED_LOCATION) {
    iVar0 = rng.get_random_int_ranged(0n, 29n)
  }
  return iVar0
}

export function get_gun_van_coord(): { x: number, y: number } {
  const loc = get_gun_van_location()
  const gunVanInfo = zones.gun_van[loc]
  return { x: gunVanInfo.x, y: gunVanInfo.y }
}
export function create_gun_van_message(): string {
  let message = ''
  const loc = get_gun_van_location()
  const gunVanInfo = zones.gun_van[loc]

  message += `\n· 位置：#${loc + 1} ${gunVanInfo.name}\n`
  message += `· 武器:\n`

  for (let i = 0; i <= 9; i++) {
    const weapon_name = tunables.get_tunable('XM22_GUN_VAN_SLOT_WEAPON_TYPE_' + i)
    const discount = tunables.get_tunable('XM22_GUN_VAN_SLOT_WEAPON_DISCOUNT_' + i)
    if (
      weapon_name !== null &&
      weapon_name !== 'invalid' &&
      weapon_name !== '0' &&
      weapon_name !== 0
    ) {
      message += `- ${weapon_name} (${10 - (discount * 10)}折)\n`
    }
  }

  message += `· 投掷物:\n`
  for (let i = 0; i <= 2; i++) {
    const throwable_name = tunables.get_tunable('XM22_GUN_VAN_SLOT_THROWABLE_TYPE_' + i)
    const discount = tunables.get_tunable('XM22_GUN_VAN_SLOT_THROWABLE_DISCOUNT_' + i)
    if (
      throwable_name !== null &&
      throwable_name !== 'invalid' &&
      throwable_name !== '0' &&
      throwable_name !== 0
    ) {
      message += `- ${throwable_name} (${10 - (discount * 10)}折)\n`
    }
  }

  return message
}
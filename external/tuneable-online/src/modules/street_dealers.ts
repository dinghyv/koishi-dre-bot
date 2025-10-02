import { SeedRandomNumberGenerator } from '../util/rng'
import * as misc from '../util/misc'
import zones from '../data/zones.json'

let street_dealer_locations = new Array<number>(3)
let street_dealer_premium = new Array<number>(3)
let street_dealer_coke = new Array<number>(3)
let street_dealer_冰糖 = new Array<number>(3)
let street_dealer_树叶 = new Array<number>(3)
let street_dealer_大叮叮 = new Array<number>(3)
let rng: SeedRandomNumberGenerator

function get_random_price(iParam0: number): number {
  let iVar0: number
  let iVar1: number

  iVar0 = rng.get_random_int_ranged(0n, BigInt(iParam0) + 1n)
  iVar1 = iVar0 % 100
  if (iVar1 < 50) {
    iVar0 = iVar0 - iVar1
  } else {
    iVar0 = iVar0 + (100 - iVar1)
  }
  if (iVar0 > iParam0) {
    return iParam0
  }
  return iVar0
}

function get_product_values(iParam0: number, iParam1: number): number {
  let iVar0: number = 0
  let iVar1: number = 0
  let iVar2: number = 0
  let iVar3: number = 0
  let bVar4: boolean

  switch (iParam0) {
    case 2:
      iVar2 = 21000 - 19000
      iVar3 = get_random_price(iVar2)
      iVar1 = 19000 + iVar3
      iVar0 = misc.system_round(iVar1 / 1.0)
      break
    case 3:
      iVar2 = 18500 - 16500
      iVar3 = get_random_price(iVar2)
      iVar1 = 16500 + iVar3
      iVar0 = misc.system_round(iVar1 / 2.0)
      break
    case 4:
      iVar2 = 16000 - 14000
      iVar3 = get_random_price(iVar2)
      iVar1 = 14000 + iVar3
      iVar0 = misc.system_round(iVar1 / 10.0)
      break
    case 7:
      iVar2 = 15850 - 13850
      iVar3 = get_random_price(iVar2)
      iVar1 = 13850 + iVar3
      iVar0 = Math.round(iVar1 / 10.0)
      break
  }
  bVar4 = iParam0 === iParam1
  if (bVar4) {
    iVar0 = misc.system_round(iVar0 * 2.0)
    iVar1 = misc.system_round(iVar1 * 2.0)
  }
  return iVar0
}

function get_premium_product(): number {
  let fVar0 = 0.0
  let fVar1: number
  let fVar2: number
  let fVar3: number
  let fVar4: number

  const tunable_70812178 = 1.5
  const tunable_2049892150 = 2.0
  const tunable_423735967 = 3.0
  const tunable_899421308 = 3.5

  fVar0 += tunable_70812178
  fVar0 += tunable_2049892150
  fVar0 += tunable_423735967
  fVar0 += tunable_899421308

  fVar1 = rng.get_random_float_ranged(0.0, fVar0)
  fVar2 = fVar0 - tunable_70812178
  fVar3 = fVar2 - tunable_2049892150
  fVar4 = fVar3 - tunable_423735967

  if (fVar1 > fVar2) return 2
  if (fVar1 > fVar3) return 3
  if (fVar1 > fVar4) return 4
  return 7
}

function assign_prices(iParam0: number) {
  const iVar0 = get_premium_product()
  street_dealer_premium[iParam0] = iVar0
  street_dealer_coke[iParam0] = get_product_values(2, iVar0)
  street_dealer_冰糖[iParam0] = get_product_values(3, iVar0)
  street_dealer_树叶[iParam0] = get_product_values(4, iVar0)
  street_dealer_大叮叮[iParam0] = get_product_values(7, iVar0)
}

function populate_street_dealers() {
  const iVar0 = Array.from({ length: 50 }, (_, i) => i)
  let iVar51 = 49n
  let iVar52: number
  rng = new SeedRandomNumberGenerator(misc.get_seed_value())
  
  while (iVar51 >= 1n) {
    iVar52 = rng.get_random_int_ranged(0n, iVar51)
    misc.swap_int(iVar0, Number(iVar51), Number(iVar52))
    iVar51 = iVar51 - 1n
  }

  let index = 0
  for (let i = 0; i < iVar0.length && index < 3; i++) {
    let location = iVar0[i]
    let x = zones.street_dealers[location].x
    let y = zones.street_dealers[location].y
    let isFar = true
    for (let j = 0; j < index; j++) {
      let prevLocation = street_dealer_locations[j]
      let prevX = zones.street_dealers[prevLocation].x
      let prevY = zones.street_dealers[prevLocation].y
      let distance = Math.sqrt((x-prevX)**2+(y-prevY)**2)
      if (distance < 1000) {
        isFar = false
        break
      }
    }
    if (isFar) {
      street_dealer_locations[index] = iVar0[i]
      index++
    }
  }

  rng = new SeedRandomNumberGenerator(misc.get_seed_value())

  for (let iVar = 0; iVar < 3; iVar++) {
    assign_prices(iVar)
  }
}

export function get_street_dealers_coord(): Array<{ x: number, y: number, name: string }> {
  populate_street_dealers()
  const coords: Array<{ x: number, y: number, name: string }> = []
  for (let i = 0; i < 3; i++) {
    const loc = street_dealer_locations[i]
    const dealerInfo = zones.street_dealers[loc]
    coords.push({
      x: dealerInfo.x,
      y: dealerInfo.y,
      name: dealerInfo.name
    })
  }
  return coords
}

export function create_street_dealers_message(): string {
  const format = (number: number) => number.toLocaleString('en-US')
  let message = ''
  let 总共 = 0
  let _all = 0

  populate_street_dealers()

  _all =
    1 * street_dealer_coke[0] +
    2 * street_dealer_冰糖[0] +
    10 * street_dealer_树叶[0] +
    10 * street_dealer_大叮叮[0] +
    1 * street_dealer_coke[1] +
    2 * street_dealer_冰糖[1] +
    10 * street_dealer_树叶[1] +
    10 * street_dealer_大叮叮[1] +
    1 * street_dealer_coke[2] +
    2 * street_dealer_冰糖[2] +
    10 * street_dealer_树叶[2] +
    10 * street_dealer_大叮叮[2]

  for (let i = 0; i <= 2; i++) {
    总共 =
      1 * street_dealer_coke[i] +
      2 * street_dealer_冰糖[i] +
      10 * street_dealer_树叶[i] +
      10 * street_dealer_大叮叮[i]
    const loc = street_dealer_locations[i]
    const coke = street_dealer_coke[i]
    const 冰糖 = street_dealer_冰糖[i]
    const 树叶 = street_dealer_树叶[i]
    const 大叮叮 = street_dealer_大叮叮[i]

    if (street_dealer_premium[i] === 2) {
      message += `· 买家 ${i + 1}：#${loc + 1} ${zones.street_dealers[loc].name}\n`
      message += `- 可可: $${format(coke * 1)} (1 * ${format(coke)})\n`
      message += `- 冰糖: $${format(冰糖 * 2)} (2 * ${format(冰糖)})\n`
      message += `- 树叶: $${format(树叶 * 10)} (10 * ${format(树叶)})\n`
      message += `- 大叮叮: $${format(大叮叮 * 10)} (10 * ${format(大叮叮)})\n`
      message += `- 总共: $${format(总共)}\n`
    } else if (street_dealer_premium[i] === 3) {
      message += `· 买家 ${i + 1}：#${loc + 1} ${zones.street_dealers[loc].name}\n`
      message += `- 冰糖: $${format(冰糖 * 2)} (2 * ${format(冰糖)})\n`
      message += `- 可可: $${format(coke * 1)} (1 * ${format(coke)})\n`
      message += `- 树叶: $${format(树叶 * 10)} (10 * ${format(树叶)})\n`
      message += `- 大叮叮: $${format(大叮叮 * 10)} (10 * ${format(大叮叮)})\n`
      message += `- 总共: $${format(总共)}\n`
    } else if (street_dealer_premium[i] === 4) {
      message += `· 买家 ${i + 1}：#${loc + 1} ${zones.street_dealers[loc].name}\n`
      message += `- 树叶: $${format(树叶 * 10)} (10 * ${format(树叶)})\n`
      message += `- 可可: $${format(coke * 1)} (1 * ${format(coke)})\n`
      message += `- 冰糖: $${format(冰糖 * 2)} (2 * ${format(冰糖)})\n`
      message += `- 大叮叮: $${format(大叮叮 * 10)} (10 * ${format(大叮叮)})\n`
      message += `- 总共: $${format(总共)}\n`
    } else if (street_dealer_premium[i] === 7) {
      message += `· 买家 ${i + 1}：#${loc + 1} ${zones.street_dealers[loc].name}\n`
      message += `- 大叮叮: $${format(大叮叮 * 10)} (10 * ${format(大叮叮)})\n`
      message += `- 可可: $${format(coke * 1)} (1 * ${format(coke)})\n`
      message += `- 冰糖: $${format(冰糖 * 2)} (2 * ${format(冰糖)})\n`
      message += `- 树叶: $${format(树叶 * 10)} (10 * ${format(树叶)})\n`
      message += `- 总共: $${format(总共)}\n`
    }
  }

  message += `*总共可获得: GTA$${format(_all)}`

  return message
}

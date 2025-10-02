import * as tunables from '../util/tunables'
import { vehicles } from '../data/vehicles_export'
import stringSimilarity from 'string-similarity'



  export function get_casino_prize(): string {
      return tunables.get_tunable('CASINO_PRIZE_VEHICLE_MODEL_HASH')
    }
    
    export function create_casino_prize() {
      const code = get_casino_prize()
      const prize = vehicles.find(
        v => typeof v.Name === 'string' && typeof code === 'string' && v.Name.toLowerCase() === code.toLowerCase()
      )
      if (prize) {
        const manu = (prize.ManufacturerDisplayName?.SimplifiedChinese || '').trim()
        const name = (prize.DisplayName?.SimplifiedChinese || '').trim()
        return {
          name: `${manu} ${name}`,
          img: prize.ImgUrl || '',
          ispurchaseable: Number(prize.isPurchaseable) === 1 ? 1 : 0
        }
      } else {
        return {
          name: code,
          img: '',
          ispurchaseable: 0
        }
      }
    }

  export function get_car_meet_prize(): string {
    return tunables.get_tunable('CAR_MEET_PRIZE_VEHICLE_MODEL_HASH')
  }
  
  export function create_car_meet_prize() {
    const code = get_car_meet_prize()
    const challengeId = tunables.get_tunable('CAR_MEET_PRIZE_VEHICLE_CHALLENGE_ID')
    const paramOne = tunables.get_tunable('CAR_MEET_PRIZE_VEHICLE_CHALLENGE_PARAM_ONE')
    const paramTwo = tunables.get_tunable('CAR_MEET_PRIZE_VEHICLE_CHALLENGE_PARAM_TWO')
    // 用 Name 字段匹配，忽略大小写
    const prize = vehicles.find(
      v => typeof v.Name === 'string' && typeof code === 'string' && v.Name.toLowerCase() === code.toLowerCase()
    )
    if (prize) {
      const manu = (prize.ManufacturerDisplayName?.SimplifiedChinese || '').trim()
      const name = (prize.DisplayName?.SimplifiedChinese || '').trim()
      return {
        name: `${manu} ${name}`,
        img: prize.ImgUrl || '',
        challengeId,
        paramOne,
        paramTwo,
        ispurchaseable: Number(prize.isPurchaseable) === 1 ? 1 : 0
      }
    } else {
      return {
        name: code,
        img: '',
        challengeId,
        paramOne,
        paramTwo,
        ispurchaseable: 0
      }
    }
  }
  export function get_promo_test(): string[] {
    return [
      tunables.get_tunable('PROMO_TEST_DRIVE_VEHICLE_1_MODEL_HASH'),
      tunables.get_tunable('PROMO_TEST_DRIVE_VEHICLE_2_MODEL_HASH'),
      tunables.get_tunable('PROMO_TEST_DRIVE_VEHICLE_3_MODEL_HASH'),
    ]
  }
  
  export function create_promo_test() {
    const codes = get_promo_test()
    return codes.map(code => {
      // 用 Name 字段匹配，忽略大小写
      const prize = vehicles.find(v => typeof v.Name === 'string' && typeof code === 'string' && v.Name.toLowerCase() === code.toLowerCase())
      if (prize) {
        const manu = (prize.ManufacturerDisplayName?.SimplifiedChinese || '').trim()
        const name = (prize.DisplayName?.SimplifiedChinese || '').trim()
        console.log('code:', code, 'matched Name:', prize.Name, 'isPurchaseable:', prize.isPurchaseable)

        return {
          name: `${manu} ${name}`,
          img: prize.ImgUrl || '',
          ispurchaseable: Number(prize.isPurchaseable) === 1 ? 1 : 0
        }
      } else {
        return {
          name: code,
          img: '',
          ispurchaseable: 0
        }
      }
    })
  }

  export function get_simeon_test(): string[] {
    return [
      tunables.get_tunable('SIMEON_TEST_DRIVE_VEHICLE_1_MODEL_HASH'),
      tunables.get_tunable('SIMEON_TEST_DRIVE_VEHICLE_2_MODEL_HASH'),
      tunables.get_tunable('SIMEON_TEST_DRIVE_VEHICLE_3_MODEL_HASH'),
      tunables.get_tunable('SIMEON_TEST_DRIVE_VEHICLE_4_MODEL_HASH'),
      tunables.get_tunable('SIMEON_TEST_DRIVE_VEHICLE_5_MODEL_HASH'),
    ]
  }
  export function create_simeon_test() {
    const codes = get_simeon_test()
    return codes.map(code => {
      const prize = vehicles.find(
        v => typeof v.Name === 'string' && typeof code === 'string' && v.Name.toLowerCase() === code.toLowerCase()
      )
      if (prize) {
        const manu = (prize.ManufacturerDisplayName?.SimplifiedChinese || '').trim()
        const name = (prize.DisplayName?.SimplifiedChinese || '').trim()
        return {
          name: `${manu} ${name}`,
          img: prize.ImgUrl || '',
          ispurchaseable: Number(prize.isPurchaseable) === 1 ? 1 : 0
        }
      } else {
        return {
          name: code,
          img: '',
          ispurchaseable: 0
        }
      }
    })
  }

  export function get_luxury_showcase(): string[] {
    return [
      tunables.get_tunable('LUXURY_SHOWCASE_VEHICLE_1_MODEL_HASH'),
      tunables.get_tunable('LUXURY_SHOWCASE_VEHICLE_2_MODEL_HASH'),
      tunables.get_tunable('LUXURY_SHOWCASE_VEHICLE_3_MODEL_HASH'),
    ]
  }
  export function create_luxury_showcase() {
    const codes = get_luxury_showcase()
    return codes.map(code => {
      const prize = vehicles.find(
        v => typeof v.Name === 'string' && typeof code === 'string' && v.Name.toLowerCase() === code.toLowerCase()
      )
      if (prize) {
        const manu = (prize.ManufacturerDisplayName?.SimplifiedChinese || '').trim()
        const name = (prize.DisplayName?.SimplifiedChinese || '').trim()
        return {
          name: `${manu} ${name}`,
          img: prize.ImgUrl || '',
          ispurchaseable: Number(prize.isPurchaseable) === 1 ? 1 : 0
        }
      } else {
        return {
          name: code,
          img: '',
          ispurchaseable: 0
        }
      }
    })
  }

  export function get_hsw_test(): string {
    return tunables.get_tunable('HSW_TEST_RIDE_MODEL_HASH')
  }
  
  export function create_hsw_test() {
    const code = get_hsw_test()
    const prize = vehicles.find(
      v => typeof v.Name === 'string' && typeof code === 'string' && v.Name.toLowerCase() === code.toLowerCase()
    )
    if (prize) {
      const manu = (prize.ManufacturerDisplayName?.SimplifiedChinese || '').trim()
      const name = (prize.DisplayName?.SimplifiedChinese || '').trim()
      return {
        name: `${manu} ${name}`,
        img: prize.ImgUrl || '',
        ispurchaseable: Number(prize.isPurchaseable) === 1 ? 1 : 0
      }
    } else {
      return {
        name: code,
        img: '',
        ispurchaseable: 0
      }
    }
  }

  type StatBar = {
    MaxSpeed: string
    Acceleration: string
    MaxBraking: string
    Agility: string
  }
  
  const statRanges = {
    MaxSpeed: [5.00, 9.89, 14.77, 19.66, 24.55, 29.43, 34.32, 39.21, 44.09, 48.98, 53.87],
    Acceleration: [0.05, 0.12, 0.19, 0.26, 0.33, 0.40, 0.48, 0.55, 0.62, 0.69, 0.76],
    MaxBraking: [0.10, 0.23, 0.35, 0.47, 0.60, 0.72, 0.85, 0.97, 1.10, 1.23, 1.35],
    Agility: [0.43, 0.50, 0.57, 0.64, 0.71, 0.78, 0.86, 0.93, 1.00, 1.07, 1.14],
  }
  
  function getStatBar(value: number, range: number[]): string {
    for (let i = 0; i < 10; ++i) {
      if (value >= range[i] && value < range[i + 1]) {
        return '■'.repeat(i + 1) + '□'.repeat(9 - i)
      }
    }
    if (value >= range[10]) return '■■■■■■■■■■'
    return '□□□□□□□□□□'
  }
  
  export function getCarStatsBar(carName: string) {
    const name = carName.replace(/\s/g, '')
    let bestScore = 0
    let bestCar: any = null
  
    for (const v of vehicles) {
      const manu = v.ManufacturerDisplayName?.SimplifiedChinese?.replace(/\s/g, '') || ''
      const disp = v.DisplayName?.SimplifiedChinese?.replace(/\s/g, '') || ''
      const trad = v.DisplayName?.TraditionalChinese?.replace(/\s/g, '') || ''
      const full = `${manu} ${disp}`.trim()
  
      // 三种方式都算分数，取最大
      const scores = [
        stringSimilarity.compareTwoStrings(name, manu + disp),
        stringSimilarity.compareTwoStrings(name, disp),
        stringSimilarity.compareTwoStrings(name, trad),
      ]
      const score = Math.max(...scores)
      if (score > bestScore) {
        bestScore = score
        bestCar = v
      }
    }
  
    if (!bestCar || bestScore < 0.8) return '输入的载具名称有误，请检查'
  
    return {
      MaxSpeed: getStatBar(bestCar.MaxSpeed, statRanges.MaxSpeed),
      Acceleration: getStatBar(bestCar.Acceleration, statRanges.Acceleration),
      MaxBraking: getStatBar(bestCar.MaxBraking, statRanges.MaxBraking),
      Agility: getStatBar(bestCar.Agility, statRanges.Agility),
      fullName: `${bestCar.ManufacturerDisplayName?.SimplifiedChinese || ''} ${bestCar.DisplayName?.SimplifiedChinese || ''}`.trim(),
      isPurchaseable: bestCar.isPurchaseable,
      Class: bestCar.Class,
      ImgUrl: bestCar.ImgUrl || '',
      Seats: bestCar.Seats ?? '未知',
      ModelName: bestCar.Name,
    }
  }
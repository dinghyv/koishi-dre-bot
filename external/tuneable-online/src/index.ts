import { Context, Schema, h } from 'koishi'
import { create_gun_van_message, get_gun_van_coord } from './modules/gun_van'
import { create_street_dealers_message, get_street_dealers_coord } from './modules/street_dealers'
import { download_tunables } from './util/tunables'
import { extractMarkLSImage,extractMarkCPImage,extractMarkCPImageNoCut } from './mark'
import path from 'path'
import sharp from 'sharp'
import {
  get_treasure_chest_location, get_skydive_coord,
  create_treasure_chest_message, get_treasure_chest_coord,
  create_buried_stash_message, get_buried_stash_coord,
  create_ls_tag_message, get_ls_tag_coord,
  create_shipwrecked_message, get_shipwrecked_coord,get_hidden_cache_coord, create_hidden_cache_message,create_skydive_message
} from './modules/collectables'
import {create_exotic_exports_message} from './modules/exotic_exports'
import { get_weekday, get_hour_and_minute, get_weather_detail,predict_next_rain } from './modules/clock'
import { create_casino_prize,create_car_meet_prize, create_promo_test,create_simeon_test,create_luxury_showcase, create_hsw_test  } from './modules/vehices'
import { getCarStatsBar } from './modules/vehices'
import fs from 'fs/promises'
import fsSync from 'fs'
export const name = 'tuneable-online'
export interface Config {}
export const Config: Schema<Config> = Schema.object({})


export function apply(ctx: Context) {
  // 启动时自动下载一次 tunables
  download_tunables().catch(console.error)

  // 每周四19点（北京时间）自动下载 tunables
  ctx.setInterval(() => {
    const now = new Date()
    // 周四（星期四是4），北京时间19点整
    if (now.getDay() === 4 && now.getHours() === 19 && now.getMinutes() === 0) {
      download_tunables().catch(console.error)
    }
  }, 60 * 1000) // 每分钟检查一次

  // 指令注册
  ctx.command('tunables-update', '手动更新tunables数据')
    .action(async () => {
      try {
        await download_tunables()
        return 'tunables 数据已更新。'
      } catch (e) {
        return 'tunables 数据更新失败。'
      }
    })

    ctx.command('武器厢型车', '查询今日武器厢型车位置与商品')
    .action(async () => {
      const coord = get_gun_van_coord()
      const markPath = path.join(__dirname, '/assets/van.png')
      const buffer = await extractMarkLSImage(coord.x, coord.y, markPath)
      const message = '-\n---武器厢型车---' + create_gun_van_message() +'\n*厢型车限定武器\n**有较高等级限制武器'
      if (buffer) {
        return [h.image(buffer, 'image/jpeg'), message]
      } else {
        return message + '\n（地图生成失败）'
      }
    })

  

  ctx.command('进出口车辆', '查询今日豪华出口车辆')
  .action(() => {
    return create_exotic_exports_message()
  })

 
  ctx.command('markcp <x:number> <y:number>', '生成佩里科岛指定坐标截图')
  .action(async (_, x, y) => {
    const markImgPath = path.join(__dirname, '/assets/treasure.png')
    const buffer = await extractMarkCPImageNoCut(x, y, markImgPath)
    if (!buffer) return '坐标超出佩里科岛范围'
    return h.image(buffer, 'image/jpeg')
  })

  ctx.command('mark <x:number> <y:number>', '生成佩里科岛指定坐标截图')
  .action(async (_, x, y) => {
    const markImgPath = path.join(__dirname, '/assets/treasure.png')
    const buffer = await extractMarkLSImage(x, y, markImgPath)
    if (!buffer) return '坐标超出佩里科岛范围'
    return h.image(buffer, 'image/jpeg')
  })

  ctx.command('天气查询', '查询GTA线上当前天气')
  .action(() => {
    const weekday = get_weekday()
    const time = get_hour_and_minute()
    const weather = get_weather_detail()
    const nextRain = predict_next_rain()
    return `-\nGTAO当前🕐时间：${weekday} ${time}\n${weather}\n${nextRain}`
  })

ctx.command('帮助', '显示机器人所有指令及功能简介')
  .action(async () => {
    const imgPath = path.join(__dirname, 'assets', 'code.png')
    if (fsSync.existsSync(imgPath)) {
      const imgBuffer = await fs.readFile(imgPath)
      return h.image(imgBuffer, 'image/png')
    } else {
      return '帮助图片未找到。'
    }
  })

ctx.command('help', '显示机器人所有指令及功能简介')
  .action(async () => {
    const imgPath = path.join(__dirname, 'assets', 'code.png')
    if (fsSync.existsSync(imgPath)) {
      const imgBuffer = await fs.readFile(imgPath)
      return h.image(imgBuffer, 'image/png')
    } else {
      return '帮助图片未找到。'
    }
  })

  ctx.command('载具 <name:text>', '查询指定载具的四维属性条')
  .action(async (_, name) => { // ← 这里加 async
    if (!name) return '请输入载具名称。例如：/载具 义警'
    const stats = getCarStatsBar(name)
    if (typeof stats === 'string') return stats
    
    // 读取特殊升级列表文件
    const dataDir = path.join(__dirname, 'data')
    let haoVehicles: string[] = []
    let imaniVehicles: string[] = []
    let missileVehicles: string[] = []
    let driftVehicles: string[] = []
    let removedVehicles: string[] = []
    
    try {
      if (fsSync.existsSync(path.join(dataDir, 'hao.json'))) {
        const haoData = await fs.readFile(path.join(dataDir, 'hao.json'), 'utf8')
        haoVehicles = JSON.parse(haoData)
      }
      
      if (fsSync.existsSync(path.join(dataDir, 'imani.json'))) {
        const imaniData = await fs.readFile(path.join(dataDir, 'imani.json'), 'utf8')
        imaniVehicles = JSON.parse(imaniData)
      }
      
      if (fsSync.existsSync(path.join(dataDir, 'missile.json'))) {
        const missileData = await fs.readFile(path.join(dataDir, 'missile.json'), 'utf8')
        missileVehicles = JSON.parse(missileData)
      }
      
      if (fsSync.existsSync(path.join(dataDir, 'drift.json'))) {
        const driftData = await fs.readFile(path.join(dataDir, 'drift.json'), 'utf8')
        driftVehicles = JSON.parse(driftData)
      }
      
      if (fsSync.existsSync(path.join(dataDir, 'vehicles-removed.json'))) {
        const removedData = await fs.readFile(path.join(dataDir, 'vehicles-removed.json'), 'utf8')
        removedVehicles = JSON.parse(removedData)
      }
    } catch (error) {
      console.error('读取特殊升级列表文件失败:', error)
    }
    
    // 检查当前载具是否在特殊升级列表中
    const fullName = stats.fullName
    // 从fullName中提取DisplayName.SimplifiedChinese部分（去掉制造商名称）
    const manufacturer = stats.fullName.split(' ')[0]
    const displayName = stats.fullName.substring(manufacturer.length + 1) || stats.fullName
    
    const specialFeatures: string[] = []
    
    // 其余文件匹配DisplayName.SimplifiedChinese
    if (haoVehicles.includes(displayName)) {
      specialFeatures.push('*此载具可在车友会升级阿浩特别工坊')
    }
    
    if (imaniVehicles.includes(displayName)) {
      specialFeatures.push('*此载具可在事务所升级伊玛尼科技')
    }
    
    if (missileVehicles.includes(displayName)) {
      specialFeatures.push('*此载具可升级防导弹锁定')
    }
    
    if (driftVehicles.includes(displayName)) {
      specialFeatures.push('*此载具可在车友会升级漂移调教')
    }
    
    // vehicles-removed.json匹配ManufacturerDisplayName.SimplifiedChinese + " " + DisplayName.SimplifiedChinese
    if (removedVehicles.includes(fullName)) {
      specialFeatures.push('⚠️ 此载具已被Rockstar下架，请等待返厂')
    }
    
    let msg = [
      `名称：${stats.fullName}`,
      `速度：${stats.MaxSpeed}`,
      `加速：${stats.Acceleration}`,
      `刹车：${stats.MaxBraking}`,
      `抓地：${stats.Agility}`,
      `座位数：${stats.Seats}`,
      `车辆类型：${stats.Class}`,
      ...specialFeatures
    ].join('\n')
    
    const localImgPath = path.join(__dirname, 'assets', 'images', `${stats.ModelName}.jpg`)
    let imgBuffer: Buffer | undefined
    if (fsSync.existsSync(localImgPath)) {
      imgBuffer = await fs.readFile(localImgPath)
    }

    if (imgBuffer) {
      return h.image(imgBuffer, 'image/jpeg') + '\n' + msg
    } else {
      return msg
    }
  })

  
    // 父指令
    const dealerCmd = ctx.command('本周车行配置', '查询本周各车行及奖品载具信息')
  
    dealerCmd
      .subcommand('转盘载具', '查询本周赌场奖品载具')
      .action(async () => {
        const prize = create_casino_prize()
        const name = prize.ispurchaseable === 0 ? `${prize.name}（返场）` : prize.name
        let imgBuffer: Buffer | undefined
        if (prize.name) {
          const stats = getCarStatsBar(prize.name)
          if (stats && typeof stats !== 'string' && stats.ModelName) {
            const localImgPath = path.join(__dirname, 'assets', 'images', `${stats.ModelName}.jpg`)
            if (fsSync.existsSync(localImgPath)) {
              imgBuffer = await fs.readFile(localImgPath)
            }
          }
        }
        const msg = `本周的DC转盘奖品载具为：\n${name}`
        if (imgBuffer) {
          return [h.image(imgBuffer, 'image/jpeg'), msg]
        } else {
          return msg
        }
      })
  
    dealerCmd
      .subcommand('车友会奖品载具', '查询本周车友会奖品载具')
      .action(async () => {
        const prize = create_car_meet_prize()
        const name = prize.ispurchaseable === 0 ? `${prize.name}（返场）` : prize.name
        let msg = `本周的车友会奖品载具为：\n${name}\n` +
          `车友会挑战组别：${prize.challengeId}\n` +
          `排名：${prize.paramOne}\n` +
          `个数：${prize.paramTwo}`
        let imgBuffer: Buffer | undefined
        if (prize.name) {
          const stats = getCarStatsBar(prize.name)
          if (stats && typeof stats !== 'string' && stats.ModelName) {
            const localImgPath = path.join(__dirname, 'assets', 'images', `${stats.ModelName}.jpg`)
            if (fsSync.existsSync(localImgPath)) {
              imgBuffer = await fs.readFile(localImgPath)
            }
          }
        }
        if (imgBuffer) {
          return [h.image(imgBuffer, 'image/jpeg'), msg]
        } else {
          return msg
        }
      })
  
    dealerCmd
      .subcommand('试驾载具', '查询本周试驾载具')
      .action(async () => {
        const vehicles = create_promo_test()
        const sharp = (await import('sharp')).default
        const gap = 32
        const width = 512, height = 384
        async function getLocalImgBufferByModelName(name: string) {
          const stats = getCarStatsBar(name)
          if (!stats || typeof stats === 'string' || !stats.ModelName) return undefined
          const localImgPath = path.join(__dirname, 'assets', 'images', `${stats.ModelName}.jpg`)
          if (fsSync.existsSync(localImgPath)) {
            return await fs.readFile(localImgPath)
          }
          return undefined
        }
        const imgs: Buffer[] = []
        for (const v of vehicles) {
          const buf = await getLocalImgBufferByModelName(v.name)
          if (buf) imgs.push(await sharp(buf).resize(width, height).toBuffer())
        }
        const totalWidth = imgs.length * width + gap * (imgs.length - 1)
        const maxHeight = height
        let left = 0
        const compositeImages = imgs.map((img) => {
          const obj = { input: img, left, top: 0 }
          left += width + gap
          return obj
        })
        let merged: Buffer | undefined
        if (compositeImages.length) {
          merged = await sharp({
            create: { width: totalWidth, height: maxHeight, channels: 3, background: '#ffffff' }
          }).composite(compositeImages).jpeg().toBuffer()
        }
        const msg = '本周的车友会试驾载具为：\n' +
          vehicles.map((v, i) => {
            const name = v.ispurchaseable === 0 ? `${v.name}（返场）` : v.name
            return `#${i + 1}：${name}`
          }).join('\n')
        if (merged) {
          return [h.image(merged, 'image/jpeg'), msg]
        } else {
          return msg
        }
      })
  
    dealerCmd
      .subcommand('西米恩车行', '查询本周西米恩车行试驾车辆')
      .action(async () => {
        const vehicles = create_simeon_test()
        const sharp = (await import('sharp')).default
        const gap = 32
        const width = 512, height = 384
        async function getLocalImgBufferByModelName(name: string) {
          const stats = getCarStatsBar(name)
          if (!stats || typeof stats === 'string' || !stats.ModelName) return undefined
          const localImgPath = path.join(__dirname, 'assets', 'images', `${stats.ModelName}.jpg`)
          if (fsSync.existsSync(localImgPath)) {
            return await fs.readFile(localImgPath)
          }
          return undefined
        }
        const imgs: Buffer[] = []
        for (const v of vehicles) {
          const buf = await getLocalImgBufferByModelName(v.name)
          if (buf) imgs.push(await sharp(buf).resize(width, height).toBuffer())
        }
        const row1 = imgs.slice(0, 2)
        const row2 = imgs.slice(2, 5)
        const row1Width = row1.length * width + gap * (row1.length - 1)
        const row2Width = row2.length * width + gap * (row2.length - 1)
        const totalWidth = Math.max(row1Width, row2Width)
        const row1Height = row1.length ? height : 0
        const row2Height = row2.length ? height : 0
        const totalHeight = row1Height + row2Height + (row2.length ? gap : 0)
        let row1Left = Math.floor((totalWidth - row1Width) / 2)
        let row2Left = Math.floor((totalWidth - row2Width) / 2)
        const compositeImages = [
          ...row1.map((img, i) => {
            const obj = { input: img, left: row1Left, top: 0 }
            row1Left += width + gap
            return obj
          }),
          ...row2.map((img, i) => {
            const obj = { input: img, left: row2Left, top: row1Height + gap }
            row2Left += width + gap
            return obj
          }),
        ]
        let merged: Buffer | undefined
        if (compositeImages.length) {
          merged = await sharp({
            create: { width: totalWidth, height: totalHeight, channels: 3, background: '#ffffff' }
          }).composite(compositeImages).jpeg().toBuffer()
        }
        const msg = '本周的西米恩车行车辆列表为：\n' +
          vehicles.map((v, i) => {
            const name = v.ispurchaseable === 0 ? `${v.name}（返场）` : v.name
            return `#${i + 1}：${name}`
          }).join('\n')
        if (merged) {
          return [h.image(merged, 'image/jpeg'), msg]
        } else {
          return msg
        }
      })
  
    dealerCmd
      .subcommand('其他车行', '查询本周豪华汽车展厅与阿浩高级测试载具')
      .action(async () => {
        const luxury = create_luxury_showcase().filter(v => v.name)
        const hsw = create_hsw_test()
        const gap = 32
        const sharp = (await import('sharp')).default
        // 取前2辆豪华展厅车
        const luxuryShow = luxury.slice(0, 2)
        // 阿浩测试车
        const hswShow = hsw && hsw.name ? [hsw] : []
        async function getLocalImgBufferByModelName(name: string) {
          const stats = getCarStatsBar(name)
          if (!stats || typeof stats === 'string' || !stats.ModelName) return undefined
          const localImgPath = path.join(__dirname, 'assets', 'images', `${stats.ModelName}.jpg`)
          if (fsSync.existsSync(localImgPath)) {
            return await fs.readFile(localImgPath)
          }
          return undefined
        }
        const luxuryImgs: Buffer[] = []
        for (const v of luxuryShow) {
          const buf = await getLocalImgBufferByModelName(v.name)
          if (buf) luxuryImgs.push(buf)
        }
        const hswImgs: Buffer[] = []
        for (const v of hswShow) {
          const buf = await getLocalImgBufferByModelName(v.name)
          if (buf) hswImgs.push(buf)
        }
        const width = 512, height = 384
        const luxuryResized = await Promise.all(luxuryImgs.map(img => sharp(img).resize(width, height).toBuffer()))
        const hswResized = await Promise.all(hswImgs.map(img => sharp(img).resize(width, height).toBuffer()))
        const totalWidth = Math.max(luxuryResized.length, hswResized.length) * width + gap * (Math.max(luxuryResized.length, hswResized.length) - 1)
        const totalHeight = (luxuryResized.length ? height : 0) + (hswResized.length ? height + gap : 0)
        const compositeImages = [
          ...luxuryResized.map((img, i) => ({
            input: img,
            left: i * (width + gap),
            top: 0,
          })),
          ...hswResized.map((img, i) => ({
            input: img,
            left: i * (width + gap),
            top: luxuryResized.length ? height + gap : 0,
          })),
        ]
        let merged: Buffer | undefined
        if (compositeImages.length) {
          merged = await sharp({
            create: {
              width: totalWidth,
              height: totalHeight,
              channels: 3,
              background: '#ffffff'
            }
          }).composite(compositeImages).jpeg().toBuffer()
        }
        let msg = '本周的豪华汽车展厅为：\n'
        msg += luxuryShow.map((v, i) => {
          const name = v.ispurchaseable === 0 ? `${v.name}（返场）` : v.name
          return `#${i + 1}：${name}`
        }).join('\n')
        msg += '\n\n本周的阿浩高级测试载具为：\n'
        msg += hsw && hsw.ispurchaseable === 0 ? `${hsw.name}（返场）` : (hsw?.name || '无')
        if (merged) {
          return [h.image(merged, 'image/jpeg'), msg]
        } else {
          return msg
        }
      })

      
        // 创建父指令：每日轮换
        const dailyCmd = ctx.command('每日轮换', '查询GTA5每日轮换内容')
      
        dailyCmd
          .subcommand('街头买家', '查询今日街头买家位置与商品')
          .action(async () => {
            // 直接调用原有逻辑
            const coords = get_street_dealers_coord()
            const markPath = path.join(__dirname, '/assets/dealer.png')
            const width = 512
            const height = 384
            const gap = 32
            const buffers = await Promise.all(coords.map(coord =>
              extractMarkLSImage(coord.x, coord.y, markPath, width, height)
            ))
            if (buffers.some(b => !b)) {
              const message = '- \n---街头买家---\n' + create_street_dealers_message()
              return message + '\n（有地图生成失败）'
            }
            const compositeImages = buffers.map((buf, i) => ({
              input: buf!, left: i * (width + gap), top: 0,
            }))
            const totalWidth = width * coords.length + gap * (coords.length - 1)
            const merged = await sharp({
              create: { width: totalWidth, height, channels: 3, background: '#ffffff' }
            }).composite(compositeImages).jpeg().toBuffer()
            const message = '- \n---街头买家---\n' + create_street_dealers_message()
            return [h.image(merged, 'image/jpeg'), message]
          })
      
        dailyCmd
          .subcommand('杰拉德包裹', '查询今日杰拉德包裹位置')
          .action(async ({ session }, type) => {
            let filePath = ''
            if (type === '点位图') {
              filePath = path.join(__dirname, 'assets', 'g_caches', '888.jpg')
            } else if (/^(?:[1-9]|1[0-5])$/.test(type)) {
              filePath = path.join(__dirname, 'assets', 'g_caches', `${type}.jpg`)
            } else {
              return '参数错误，请输入“点位图”或1-15之间的数字。\n使用方法：先获取点位图，找到您的包裹对应的数字，然后再@我 杰拉德包裹 输入该数字即可快速查询所有可能出现的位置。'
            }
            if (!fsSync.existsSync(filePath)) {
              return '图片不存在，请检查文件。'
            }
            const fileBuffer = fsSync.readFileSync(filePath)
            await session.send(h.image(fileBuffer, 'image/jpeg'))
            return null
          })
        dailyCmd
          .subcommand('ls涂鸦', '查询今日LS涂鸦位置')
          .action(async () => {
            const coords = get_ls_tag_coord()
            const markPath = path.join(__dirname, '/assets/tag.png')
            const width = 512, height = 384, gap = 32
            const buffers = await Promise.all(coords.map(coord =>
              extractMarkLSImage(coord.x, coord.y, markPath, width, height)
            ))
            if (buffers.some(b => !b)) {
              return create_ls_tag_message() + '\n（有地图生成失败）'
            }
            const compositeImages = buffers.map((buf, i) => ({
              input: buf!, left: i * (width + gap), top: 0,
            }))
            const totalWidth = width * coords.length + gap * (coords.length - 1)
            const merged = await sharp({
              create: { width: totalWidth, height, channels: 3, background: '#ffffff' }
            }).composite(compositeImages).jpeg().toBuffer()
            return [h.image(merged, 'image/jpeg'), create_ls_tag_message()]
          })
      
        dailyCmd
          .subcommand('沉船', '查询今日沉船位置')
          .action(async () => {
            const coords = get_shipwrecked_coord()
            const markPath = path.join(__dirname, '/assets/shipwrecked.png')
            const buffer = await extractMarkLSImage(coords[0].x, coords[0].y, markPath)
            if (!buffer) return create_shipwrecked_message() + '\n（地图生成失败）'
            return [h.image(buffer, 'image/jpeg'), create_shipwrecked_message()]
          })
      
        dailyCmd
          .subcommand('隐藏包裹', '查询今日隐藏宝藏位置')
          .action(async () => {
            const leftLS = -4140
            const rightLS = 4860
            const bottomLS = -5100
            const topLS = 8400
            const coords = get_hidden_cache_coord()
            const markPath = path.join(__dirname, '/assets/cache.png')
            const width = 1024, height = 1536
            const mapPath = path.join(__dirname, '/assets/gta-map.png')
            const compositeList = await Promise.all(coords.map(async (coord) => {
              const markBuffer = await sharp(markPath).resize({ width: 54, height: 54 }).toBuffer()
              const px = (coord.x - leftLS) * width / (rightLS - leftLS)
              const py = (topLS - coord.y) * height / (topLS - bottomLS)
              return {
                input: markBuffer,
                left: Math.round(px - 27),
                top: Math.round(py - 27),
              }
            }))
            const mapBuffer = await sharp(mapPath)
              .resize({ width, height })
              .composite(compositeList)
              .jpeg()
              .toBuffer()
            return [h.image(mapBuffer, 'image/jpeg'), create_hidden_cache_message()]
          })

          dailyCmd
          .subcommand('跳伞', '查询今日跳伞位置')
          .action(async () => {
            const leftLS = -4140
            const rightLS = 4860
            const bottomLS = -5100
            const topLS = 8400
            const coords = get_skydive_coord()
            const markPath = path.join(__dirname, '/assets/skydive.png')
            const width = 1024, height = 1536
            const mapPath = path.join(__dirname, '/assets/gta-map.png')
            const compositeList = await Promise.all(coords.map(async (coord) => {
              const markBuffer = await sharp(markPath).resize({ width: 54, height: 54 }).toBuffer()
              const px = (coord.x - leftLS) * width / (rightLS - leftLS)
              const py = (topLS - coord.y) * height / (topLS - bottomLS)
              return {
                input: markBuffer,
                left: Math.round(px - 27),
                top: Math.round(py - 27),
              }
            }))
            const mapBuffer = await sharp(mapPath)
              .resize({ width, height })
              .composite(compositeList)
              .jpeg()
              .toBuffer()
            return [h.image(mapBuffer, 'image/jpeg'), create_skydive_message()]
          })
      
        dailyCmd
          .subcommand('地下藏匿品', '查询今日佩里科岛埋藏物位置')
          .action(async () => {
            const coords = get_buried_stash_coord()
            const markPath = path.join(__dirname, '/assets/cache.png')
            const width = 512, height = 384, gap = 32
            const buffers = await Promise.all(coords.map(coord =>
              extractMarkCPImage(coord.x, coord.y, markPath, width, height)
            ))
            if (buffers.some(b => !b)) {
              return create_buried_stash_message() + '\n（有地图生成失败）'
            }
            const compositeImages = buffers.map((buf, i) => ({
              input: buf!,
              left: i * (width + gap),
              top: 0,
            }))
            const totalWidth = width * coords.length + gap * (coords.length - 1)
            const merged = await sharp({
              create: { width: totalWidth, height, channels: 3, background: '#ffffff' }
            }).composite(compositeImages).jpeg().toBuffer()
            return [h.image(merged, 'image/jpeg'), create_buried_stash_message()]
          })
      
        dailyCmd
          .subcommand('藏宝箱', '查询今日佩里科岛宝箱位置')
          .action(async () => {
            const coords = get_treasure_chest_coord()
            const markPath = path.join(__dirname, '/assets/treasure.png')
            const width = 512, height = 384, gap = 32
            const buffers = await Promise.all(coords.map(coord =>
              extractMarkCPImage(coord.x, coord.y, markPath, width, height)
            ))
            const firstLoc = get_treasure_chest_location(0)
            const secondLoc = get_treasure_chest_location(1)
            const webp1Url = `https://gtaweb.eu/_sources/maps_gtao/tips/cp_tc_l_${firstLoc + 1}.webp`
            const webp2Url = `https://gtaweb.eu/_sources/3/maps_gtao/tips/cp_tc_w_${String(secondLoc - 12)}.webp`
            async function fetchWebpOrBlank(url: string) {
              try {
                const res = await fetch(url)
                if (!res.ok) throw new Error('img not ok')
                const buf = Buffer.from(await res.arrayBuffer())
                const resized = await sharp(buf)
                  .resize(width, height, { fit: 'contain', background: '#ffffff' })
                  .toBuffer()
                return resized
              } catch {
                return await sharp({
                  create: { width, height, channels: 3, background: '#ffffff' }
                }).jpeg().toBuffer()
              }
            }
            const webp1 = await fetchWebpOrBlank(webp1Url)
            const webp2 = await fetchWebpOrBlank(webp2Url)
            if (buffers.some(b => !b)) {
              return create_treasure_chest_message() + '\n（有地图生成失败）'
            }
            const row1 = [webp1, webp2]
            const row2 = buffers
            const totalWidth = width * 2 + gap
            const totalHeight = height * 2 + gap
            const compositeImages = [
              { input: row1[0], left: 0, top: 0 },
              { input: row1[1], left: width + gap, top: 0 },
              { input: row2[0], left: 0, top: height + gap },
              { input: row2[1], left: width + gap, top: height + gap },
            ]
            const merged = await sharp({
              create: { width: totalWidth, height: totalHeight, channels: 3, background: '#ffffff' }
            }).composite(compositeImages).jpeg().toBuffer()
            return [h.image(merged, 'image/jpeg'), create_treasure_chest_message()]
          })

          dailyCmd
          .subcommand('进出口车辆', '查询今日豪华出口车辆')
          .action(() => {
            return create_exotic_exports_message()
          })
      

ctx.command('GTA6倒计时', '查询GTA6距离发售还有多久')
  .action(async () => {
    const release = new Date('2026-05-26T00:00:00+08:00') // 北京时间
    const now = new Date()
    let diff = release.getTime() - now.getTime()
    if (diff <= 0) return 'GTA6已经发售啦！'

    const days = Math.floor(diff / (1000 * 60 * 60 * 24))
    diff -= days * (1000 * 60 * 60 * 24)
    const hours = Math.floor(diff / (1000 * 60 * 60))
    diff -= hours * (1000 * 60 * 60)
    const minutes = Math.floor(diff / (1000 * 60))
    diff -= minutes * (1000 * 60)
    const seconds = Math.floor(diff / 1000)

    const text = `距离GTA6发售还有：\n${days}天${hours}小时${minutes}分${seconds}秒`

    const bgPath = path.join(__dirname, 'assets', 'gta6.jpg')
    if (!fsSync.existsSync(bgPath)) return text

    // 获取底图尺寸
    const sharp = (await import('sharp')).default
    const bg = sharp(bgPath)
    const meta = await bg.metadata()
    const width = meta.width || 1000
    const height = meta.height || 600

    // 字体更大，SVG高度与底图一致，文字在底部
    const svg = `
      <svg width="${width}" height="${height}">
        <style>
          .title { fill: #fff; font-size: 100px; font-weight: bold; font-family: '微软雅黑', Arial, sans-serif; text-shadow: 4px 4px 16px #000; }
          .count { fill: #fff; font-size: 120px; font-weight: bold; font-family: '微软雅黑', Arial, sans-serif; text-shadow: 4px 4px 16px #000; }
        </style>
        <text x="50%" y="${height - 160}" text-anchor="middle" class="title">距离GTA6发售还剩：</text>
        <text x="50%" y="${height - 60}" text-anchor="middle" class="count">${days}天${hours}小时${minutes}分钟${seconds}秒</text>
      </svg>
    `
    const svgBuffer = Buffer.from(svg)

    const composed = await bg
      .composite([
        {
          input: svgBuffer,
          top: 0,
          left: 0
        }
      ])
      .jpeg()
      .toBuffer()

    return [h.image(composed, 'image/jpeg'), text]
  })
      }




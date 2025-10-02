import sharp from 'sharp'
import path from 'path'

const mapWidthLS = 8192
const mapHeightLS = 12288

const leftLS = -4140
const rightLS = 4860
const bottomLS = -5100
const topLS = 8400

const mapPathLS = path.join(__dirname, '/assets/gta-map.png')
const outputWidthLS = 512

const mapWidthCP = 2560
const mapHeightCP = 2560

const leftCP = 3700
const rightCP = 5748
const bottomCP = -6198
const topCP = -4150

const mapPathCP = path.join(__dirname, '/assets/cayo-perico.jpg')

/**
 * 生成带标记点的洛圣都地图截图
 */
export async function extractMarkLSImage(
    x: number,
    y: number,
    markImgPath: string,
    width = 1024,
    height = 768
  ): Promise<Buffer | null> {
    if (x < leftLS || x > rightLS || y < bottomLS || y > topLS) {
      return null
    }
    // 坐标转换
    x = (x - leftLS) * mapWidthLS / (rightLS - leftLS)
    y = (topLS - y) * mapHeightLS / (topLS - bottomLS)
    const leftIndex = Math.floor((x >= width) ? ((x <= mapWidthLS - width) ? (x - width) : mapWidthLS - width * 2) : 0)
    const aboveIndex = Math.floor((y >= height) ? ((y <= mapHeightLS - height) ? (y - height) : mapHeightLS - height * 2) : 0)
  
    // 固定 marker 大小
    const newMarkWidth = 54
    const newMarkHeight = 54
    const markBuffer = await sharp(markImgPath)
      .resize({ width: newMarkWidth, height: newMarkHeight })
      .toBuffer()
  
    // 合成地图和标记，marker 居中
    const mapBuffer = await sharp(mapPathLS)
      .extract({ left: leftIndex, top: aboveIndex, width: width * 2, height: height * 2 })
      .composite([{
        input: markBuffer,
        left: Math.round(x - leftIndex - newMarkWidth / 2),
        top: Math.round(y - aboveIndex - newMarkHeight / 2)
      }])
      .toBuffer()
  
    // 最后整体缩放输出，保证marker不会被过度缩小
    const finalBuffer = await sharp(mapBuffer)
      .resize({ width: outputWidthLS })
      .jpeg()
      .toBuffer()
  
    return finalBuffer
  }

/**
 * 生成带标记点的Cayo Perico地图截图（参数待填写）
 */

export async function extractMarkCPImage(
  x: number,
  y: number,
  markImgPath: string,
  width = 1024,
  height = 768
): Promise<Buffer | null> {
  if (x < leftCP || x > rightCP || y < bottomCP || y > topCP) {
    return null
  }
  // 坐标转换到图片像素
  const px = (x - leftCP) * mapWidthCP / (rightCP - leftCP)
  const py = (topCP - y) * mapHeightCP / (topCP - bottomCP)

  // 计算裁剪区域，保证不超出边界
  const leftIndex = Math.floor((px >= width) ? ((px <= mapWidthCP - width) ? (px - width) : mapWidthCP - width * 2) : 0)
  const aboveIndex = Math.floor((py >= height) ? ((py <= mapHeightCP - height) ? (py - height) : mapHeightCP - height * 2) : 0)
  const extractWidth = Math.min(width * 2, mapWidthCP - leftIndex)
  const extractHeight = Math.min(height * 2, mapHeightCP - aboveIndex)

  // 固定 marker 大小
  const newMarkWidth = 54
  const newMarkHeight = 54
  const markBuffer = await sharp(markImgPath)
    .resize({ width: newMarkWidth, height: newMarkHeight })
    .toBuffer()


  // 计算 marker 放置位置，防止 NaN
  let markerLeft = Math.round(px - leftIndex - newMarkWidth / 2)
  let markerTop = Math.round(py - aboveIndex - newMarkHeight / 2)
  if (!Number.isFinite(markerLeft)) markerLeft = 0
  if (!Number.isFinite(markerTop)) markerTop = 0

  // 合成地图和标记（marker 居中）
  const mapBuffer = await sharp(mapPathCP)
    .extract({ left: leftIndex, top: aboveIndex, width: extractWidth, height: extractHeight })
    .composite([{
      input: markBuffer,
      left: markerLeft,
      top: markerTop
    }])
    .toBuffer()

  // 最后整体缩放输出
  const finalBuffer = await sharp(mapBuffer)
    .resize({ width })
    .jpeg()
    .toBuffer()

  return finalBuffer
}

export async function extractMarkCPImageNoCut(
  x: number,
  y: number,
  markImgPath: string
): Promise<Buffer | null> {
  if (x < leftCP || x > rightCP || y < bottomCP || y > topCP) {
    return null
  }
  // 坐标转换到图片像素
  const px = (x - leftCP) * mapWidthCP / (rightCP - leftCP)
  const py = (topCP - y) * mapHeightCP / (topCP - bottomCP)

  // 固定 marker 大小
  const newMarkWidth = 54
  const newMarkHeight = 54
  const markBuffer = await sharp(markImgPath)
    .resize({ width: newMarkWidth, height: newMarkHeight })
    .toBuffer()

  // 直接在大地图上标记
  const mapBuffer = await sharp(mapPathCP)
    .composite([{
      input: markBuffer,
      left: Math.round(px - newMarkWidth / 2),
      top: Math.round(py - newMarkHeight / 2)
    }])
    .jpeg()
    .toBuffer()

  return mapBuffer
}
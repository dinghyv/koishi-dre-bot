import { Context, h } from 'koishi'
const path = require('path')
const fs = require('fs')

export const name = 'gtamap'

export function apply(ctx: Context) {
  let weekUpdateMsg = '本周暂无更新内容。'
ctx.command('WeeklyUpdates <text:text>')
  .action(async ({ session }, text) => {
    if (!text) return '请输入要设置的本周更新内容（文本或图片链接）。'
    weekUpdateMsg = text
    return '本周更新内容已更新。'
  })

ctx.command('本周更新内容')
  .action(async ({ session }) => {
    if (weekUpdateMsg.startsWith('https://')) {
      return h.image(weekUpdateMsg)
    } else {
      return weekUpdateMsg
    }
  })

}
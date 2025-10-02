import { Context, h } from 'koishi';
import { Schema } from 'koishi'
import { initPSN,getAllGameTitlesText,getRecentPlayedGames,getUserBasicInfo} from './psn';
import { makeUniversalSearch,exchangeNpssoForAccessCode, exchangeAccessCodeForAuthTokens, } from 'psn-api';
export const name = 'bot';
import { getAllFriendsCount } from './psn';
import { getUserOnlineStatus } from './psn';
import { getTrophySummary } from './psn';
import { getAllRanking } from './db';
import { getUserPSN, setUserPSN,setRanking,pool } from './db';
import sharp from 'sharp';
import path from 'path';
import axios from 'axios';
import fs from 'fs/promises';
import { getAvatar,saveSessionAndUserInfo } from './psn';
import { Config, LotteryConfig, getLotteryTable, getLotteryResult, getLotteryRecord, updateLotteryRecord } from './lottery'
export { Config } from './lottery'
import { QQBot } from '@koishijs/plugin-adapter-qq';
import {} from "@satorijs/adapter-qq";



let npsso = 'xk9TRDtapDVFQHhAKSkflfbkGDZosdl0RNLPS846Q7DDXRYiCaX4IrVRuE5c33ij';
initPSN(npsso);


const psn_random = [
  'Antired07',
  'Dinghy_421',
  'Remain_122',
  'hushed_122',
  'Mjx121418',
  'Howlett421',
  'LIevesu'
];
const AdminList: string[] = ["Alice","2D41C47B285E7DB313E19D2D80F74828", "3F94287E920933C2A01D2F54DAAB2F41","A8AD79C7E0C81A1999F0B06195AE3FFB","5BF0ECD508300A948B6C68D5A62AC259","F2E4CDBB835CD72BC71CB5CC4519D583"];
let current_hd = '';
let current_hd_table = '';
let CJQ = 0; // 抽奖人数
let isCJ = 0; // 是否有抽奖活动，0=无，1=有
let cj_table = ''; // 当前抽奖表名
let cj_idx = 0; // 抽奖序号

const commandCooldownMap = new Map<string, number>();

/**
 * 检查冷却时间
 * @param userId 用户ID
 * @param command 指令名
 * @param cooldown 冷却秒数
 * @returns 返回剩余秒数或false
 */
function isInCooldown(userId: string, command: string, cooldown = 5): number | false {
  const key = `${userId}:${command}`;
  const now = Date.now();
  const last = commandCooldownMap.get(key) || 0;
  const remain = cooldown * 1000 - (now - last);
  if (remain > 0) {
    return Math.ceil(remain / 1000); // 返回剩余秒数
  }
  commandCooldownMap.set(key, now);
  return false;
}

export async function apply(ctx: Context, config: LotteryConfig) {

  ctx.command('更新NPSSO <newNpsso:text>', '更新NPSSO并重新初始化PSN')
  .action(async ({ session }, newNpsso) => {
    if (!newNpsso) return '请输入新的NPSSO。';
    npsso = newNpsso;
    try {
      await initPSN(npsso);
      return 'NPSSO已更新并重新初始化PSN成功。';
    } catch (e) {
      return 'NPSSO更新失败，请检查输入是否正确。';
    }
  });  

  ctx.command('绑定 <psn:text>')
    .action(async ({ session }, psn) => {



      const cooldown = isInCooldown(session.userId, '绑定', 10);
      if (cooldown) {
        return `绑定操作正在冷却中，请${cooldown}秒后再试。`;
      }
      if (!psn) {
        const example = psn_random[Math.floor(Math.random() * psn_random.length)];
        return `请提供 PSN ID，例如：\n@德瑞博士 /绑定 ${example}`;
      }
      
      // 每次绑定时都获取新的 accessToken
      let accessToken = '';
      try {
        const accessCode = await exchangeNpssoForAccessCode(npsso);
        const authTokens = await exchangeAccessCodeForAuthTokens(accessCode);
        accessToken = authTokens.accessToken;
      } catch (e) {
        return '获取 accessToken 失败，请稍后重试。';
      }

      // 获取 accountId
      let accountId = '';
      try {
        const result = await makeUniversalSearch({ accessToken }, psn, "SocialAllAccounts");
        const responses = result?.domainResponses;
        const social = responses?.find(r => r.domain === 'SocialAllAccounts');
        accountId = social?.results?.[0]?.socialMetadata?.accountId;
        if (!accountId) return '未能找到该 PSN ID，请检查输入是否正确。';
      } catch (e) {
        return '获取 accountId 失败，请稍后重试。';
      }

      const old = (await getUserPSN(session.userId))?.psn;
      await setUserPSN(session.userId, psn, accountId);
      if (old) {
        return `已更新绑定：${old} → ${psn}`;
      }
      return `绑定成功，您绑定的 PSN 为：${psn} \n您现在可以进行查询奖杯、账号信息，进行群内积分签到等操作！`;
    });
  

  ctx.command('查询已绑定PSN')
    .action(async ({ session }) => {
    const allowedGuilds = [
    '313EFD93823C773AAAD0D365F15383B1',
    '1CB5FE56432F9DAE000DAFCD891F3E6D',
    '3AC3EBA6E5AEC2FAD1A0E01575F3B217'
  ]
  // 判断群ID

      const cooldown = isInCooldown(session.userId, '查询已绑定PSN', 30);
      if (cooldown) {
        return `查询PSN操作过于频繁，请${cooldown}秒后再试。`;
      }
      const user = await getUserPSN(session.userId);
      if (!user) {
        const example = psn_random[Math.floor(Math.random() * psn_random.length)];
        return `您还未绑定PSN。@我选择 绑定 并输入您的PSN在线ID进行绑定。\n绑定后可进行查询奖杯、账号信息，进行群内积分签到等操作！\n例：@德瑞博士 /绑定 ${example}`;
      }

      const psn = user.psn;
      const accountId = user.accountId;
      const info = await getUserBasicInfo(psn);

      // 获取在线状态和最近游玩
      let onlineStatusText = '';
      let recent = '';
      let friendsCountText = '';
      try {
        const accessCode = await exchangeNpssoForAccessCode(npsso);
        const authTokens = await exchangeAccessCodeForAuthTokens(accessCode);
        const accessToken = authTokens.accessToken;
        const status = await getUserOnlineStatus({ accessToken }, accountId);
        if (status.availability === 'availableToPlay') {
          onlineStatusText = '当前在线状态：🟢在线';
        } else if (status.availability === 'doNotDisturb') {
          onlineStatusText = '当前在线状态：🟡繁忙';
        } else if (status.availability === 'unavailable') {
          onlineStatusText = '当前在线状态：🔘离线';
          if (status.lastOnlineDate) {
            const date = new Date(status.lastOnlineDate);
            date.setHours(date.getHours() + 8);
            onlineStatusText += `\n上次在线：${date.toISOString().replace('T', ' ').substring(0, 19)}`;
          }
        }
        recent = await getRecentPlayedGames({ accessToken }, accountId);

        // 获取好友总数
        const friendsCount = await getAllFriendsCount({ accessToken }, accountId);
        if (typeof friendsCount === 'number' && friendsCount > 0) {
          friendsCountText = `您好友总数量：${friendsCount}位`;
        }
      } catch {
        // 获取失败则不显示
      }

      const avatar = info.profilePicUrl || info.avatarUrl;
      const nickname = [info.firstName, info.lastName].filter(Boolean).join(' ');

      return [
        avatar ? h.image(avatar) : '',
        `-\n您绑定的PSN为：${psn}`,
        nickname ? `您的昵称为：${nickname}` : '',
        info.country || info.language ? `账号地区：${info.country || '未知'}  语言：${info.language || '未知'}` : '',
        info.mutualFriendsCount !== undefined ? `您的双向好友数量：${info.mutualFriendsCount}位` : '',
        friendsCountText,
        info.isPsPlus !== undefined ? `是否为PS Plus会员：${info.isPsPlus ? '是' : '否'}` : '',
        onlineStatusText,
        recent
      ].filter(Boolean).join('\n');
    });

  ctx.command('查询奖杯').action(async ({ session }) => {

            const allowedGuilds = [
    '313EFD93823C773AAAD0D365F15383B1',
    '1CB5FE56432F9DAE000DAFCD891F3E6D',
    '3AC3EBA6E5AEC2FAD1A0E01575F3B217'
  ]
  // 判断群ID

    const cooldown = isInCooldown(session.userId, '查询奖杯', 30);
    if (cooldown) {
      return `查询奖杯5分钟只能查询一次，请${cooldown}秒后再试。`;
    }
    const user = await getUserPSN(session.userId);
    if (!user) {
      const example = psn_random[Math.floor(Math.random() * psn_random.length)];
      return `您还未绑定PSN。@我选择 绑定 并输入您的PSN在线ID进行绑定。\n绑定后可进行查询奖杯、账号信息，进行群内积分签到等操作！\n例：@德瑞博士 /绑定 ${example}`;
    }
    const psn = user.psn;
    const accountId = user.accountId;
    try {
      const accessCode = await exchangeNpssoForAccessCode(npsso);
      const authTokens = await exchangeAccessCodeForAuthTokens(accessCode);
      const accessToken = authTokens.accessToken;

      // 获取个人信息
      const info = await getUserBasicInfo(psn);
      const avatar = info.profilePicUrl || info.avatarUrl;
      const nickname = [info.firstName, info.lastName].filter(Boolean).join(' ');

      // 获取GTA5奖杯数和是否白金
      const resultObj = await getAllGameTitlesText(accountId, psn);
      const result = resultObj.text;
      const gta5TrophyCount = resultObj.gta5TrophyCount;
      const gta5Platinum = resultObj.gta5Platinum;

      // 获取奖杯等级和奖杯数量
      const summary = await getTrophySummary({ accessToken }, accountId);
      if (!summary.trophyLevel || !summary.earnedTrophies) return result + '\n\n未能获取奖杯信息。';

      const { bronze, silver, gold, platinum } = summary.earnedTrophies;
      const total = bronze + silver + gold + platinum;
      const trophyLevel = summary.trophyLevel;

      // 写入数据库
      await setRanking(psn, gta5TrophyCount, !!gta5Platinum, platinum, total, trophyLevel);

      const trophyInfo = [
        `🏆 奖杯等级：${trophyLevel}`,
        `🏅 获得奖杯总数：${total}`,
        `🥇 白金奖杯：${platinum}`,
        `🥈 金色奖杯：${gold}`,
        `🥉 白银奖杯：${silver}`,
        `🏵️ 青铜奖杯：${bronze}`,
      ].join('\n');

      // 头像、昵称、账号信息放最上面，奖杯信息放最后
      return [
        avatar ? h.image(avatar) : '',
        nickname ? `- \n昵称：${nickname}` : '',
        result,
        trophyInfo
      ].filter(Boolean).join('\n\n');
    } catch (e: any) {
      return `查询失败：${e.message || e}`;
    }
  });

  ctx.command('查询他人PSN <psn:text>')
    .action(async ({ session }, psn) => {
    const allowedGuilds = [
    '313EFD93823C773AAAD0D365F15383B1',
    '1CB5FE56432F9DAE000DAFCD891F3E6D',
    '3AC3EBA6E5AEC2FAD1A0E01575F3B217'
  ]
  // 判断群ID

      const cooldown = isInCooldown(session.userId, '查询他人PSN', 30);
      if (cooldown) {
        return `查询他人PSN正在冷却中，请${cooldown}秒后再试。`;
      }
      if (!psn) return '请输入要查询的PSN账号。'
      try {
        // 获取accessToken
        const accessCode = await exchangeNpssoForAccessCode(npsso)
        const authTokens = await exchangeAccessCodeForAuthTokens(accessCode)
        const accessToken = authTokens.accessToken

        // 用 makeUniversalSearch 获取 accountId
        const result = await makeUniversalSearch({ accessToken }, psn, "SocialAllAccounts");
        const responses = result?.domainResponses;
        const social = responses?.find(r => r.domain === 'SocialAllAccounts');
        const accountId = social?.results?.[0]?.socialMetadata?.accountId;
        if (!accountId) return '未找到该PSN账号信息。'

        // 获取基本信息
        const info = await getUserBasicInfo(psn)
        const avatar = info.profilePicUrl || info.avatarUrl
        const nickname = [info.firstName, info.lastName].filter(Boolean).join(' ')

        // 在线状态
        let onlineStatusText = ''
        try {
          const status = await getUserOnlineStatus({ accessToken }, accountId)
          if (status.availability === 'availableToPlay') {
            onlineStatusText = '当前在线状态：🟢在线'
          } else if (status.availability === 'doNotDisturb') {
            onlineStatusText = '当前在线状态：🟡繁忙'
          } else if (status.availability === 'unavailable') {
            onlineStatusText = '当前在线状态：🔘离线'
            if (status.lastOnlineDate) {
              const date = new Date(status.lastOnlineDate)
              date.setHours(date.getHours() + 8)
              onlineStatusText += `\n上次在线：${date.toISOString().replace('T', ' ').substring(0, 19)}`
            }
          }
        } catch {}

        // 最近游玩
        let recent = ''
        try {
          recent = await getRecentPlayedGames({ accessToken }, accountId)
        } catch {}

        // 奖杯信息
        let trophyInfo = ''
        try {
          const summary = await getTrophySummary({ accessToken }, accountId)
          if (summary.trophyLevel && summary.earnedTrophies) {
            const { bronze, silver, gold, platinum } = summary.earnedTrophies
            const total = bronze + silver + gold + platinum
            trophyInfo = [
              `🏆 奖杯等级：${summary.trophyLevel}`,
              `🏅 获得奖杯总数：${total}`,
              `🥇 白金奖杯：${platinum}`,
              `🥈 金色奖杯：${gold}`,
              `🥉 白银奖杯：${silver}`,
              `🏵️ 青铜奖杯：${bronze}`,
            ].join('\n')
          } else {
            trophyInfo = '未能获取奖杯信息。'
          }
        } catch {
          trophyInfo = '未能获取奖杯信息。'
        }

        // 账号基本信息
        return [
          avatar ? h.image(avatar) : '',
          nickname ? `昵称：${nickname}` : '',
          `PSN账号：${psn}`,
          info.country || info.language ? `账号地区：${info.country || '未知'}  语言：${info.language || '未知'}` : '',
          info.isPsPlus !== undefined ? `是否为PS Plus会员：${info.isPsPlus ? '是' : '否'}` : '',
          onlineStatusText,
          recent,
          trophyInfo
        ].filter(Boolean).join('\n\n')
      } catch (e: any) {
        return `查询失败：${e.message || e}`
      }
    })

  ctx.command('查询排名').action(async ({ session }) => {

    const allowedGuilds = [
    '313EFD93823C773AAAD0D365F15383B1',
    '1CB5FE56432F9DAE000DAFCD891F3E6D',
    '3AC3EBA6E5AEC2FAD1A0E01575F3B217'
  ]
  // 判断群ID

    const cooldown = isInCooldown(session.userId, '查询排名', 30);
    if (cooldown) {
      return `查询排名操作过于频繁，请${cooldown}秒后再试。`;
    }
    const list = await getAllRanking();

    // 榜单数据
    const gta5PlatinumList = list.filter(item => !!item.gta5_platinum);
    const totalTop = [...list].sort((a, b) => b.total - a.total).slice(0, 5);
    const platinumTop = [...list].sort((a, b) => b.platinum - a.platinum).slice(0, 5);

    // 统计每个玩家在榜单出现的次数
    const countMap: Record<string, number> = {};
    [gta5PlatinumList, totalTop, platinumTop].forEach(arr => {
      arr.forEach(item => {
        countMap[item.psn] = (countMap[item.psn] || 0) + 1;
      });
    });

    // 找到出现次数最多的玩家
    let topPlayer = '';
    let topCount = 0;
    for (const [psn, count] of Object.entries(countMap)) {
      if (count > topCount) {
        topPlayer = psn;
        topCount = count;
      }
    }

    let topPlayerMsg = '';
    try {
      if (topPlayer) {
        const info = await getUserBasicInfo(topPlayer);
        const avatarUrl = info.profilePicUrl || info.avatarUrl;
        let winnerImageBuffer: Buffer | undefined;

        if (avatarUrl) {
          // 下载头像
          const avatarRes = await axios.get(avatarUrl, { responseType: 'arraybuffer' });
          const avatarBuffer = Buffer.from(avatarRes.data);

          // 读取winner.png
          const winnerPath = path.resolve(__dirname, 'winner.png');
          const winnerBuffer = await fs.readFile(winnerPath);

          // 获取头像尺寸
          const avatarMeta = await sharp(avatarBuffer).metadata();
          const width = avatarMeta.width || 256;
          const height = avatarMeta.height || 256;
          const winnerSize = Math.floor(Math.min(width, height) / 2);

          // 合成
          winnerImageBuffer = await sharp(avatarBuffer)
            .composite([{
              input: await sharp(winnerBuffer).resize(winnerSize, winnerSize).toBuffer(),
              left: width - winnerSize,
              top: height - winnerSize,
            }])
            .png()
            .toBuffer();
        }

        topPlayerMsg = [
          winnerImageBuffer ? h.image(winnerImageBuffer, 'image/png') : (avatarUrl ? h.image(avatarUrl) : ''),
          `-\n本群游戏排行第一：${topPlayer}（共上榜${topCount}次）`
        ].filter(Boolean).join('\n');
      }
    } catch {
      // 图片处理异常时只发文本
      if (topPlayer) {
        topPlayerMsg = `-\n本群游戏排行第一：${topPlayer}（共上榜${topCount}次）`;
      }
    }

    // 组装榜单文本
    const gta5PlatinumText = gta5PlatinumList.length
      ? gta5PlatinumList.map(item => item.psn).join('、')
      : '暂无白金GTA5玩家';
    const totalTopText = totalTop.map((item, idx) => `第${idx + 1}名：${item.psn}（奖杯总数：${item.total}）`).join('\n') || '暂无数据';
    const platinumTopText = platinumTop.map((item, idx) => `第${idx + 1}名：${item.psn}（白金数：${item.platinum}）`).join('\n') || '暂无数据';

    return [
      topPlayerMsg,
      '本群游戏排名如下：',
      '🏅 白金GTA5玩家：\n' + gta5PlatinumText,
      '🎖️ 奖杯总数前5：\n' + totalTopText,
      '🥇 白金游戏最多前5：\n' + platinumTopText,
    ].filter(Boolean).join('\n');
  });
ctx.command('签到', 'QQ群每日签到')
  .action(async ({ session }) => {
    const cooldown = isInCooldown(session.userId, '签到', 10);
    if (cooldown) {
      return `操作过于频繁，请${cooldown}秒后再试。`;
    }
    saveSessionAndUserInfo(session);
    await getAvatar();

    let user = await getUserPSN(session.userId);
    if (!user || !user.psn) {
      return [
        '请先绑定PSN账号后再签到。',
        '-o  np'
      ].join('\n');
    }

    const now = new Date();
    now.setHours(now.getHours() + 8); // 北京时间
    const todayStr = now.toISOString().slice(0, 10);

    // 判断今天是否已签到
    if (user.lastsign) {
      const lastSignDate = new Date(user.lastsign).toISOString().slice(0, 10);
      if (lastSignDate === todayStr) {
        return [
          `您今天签到过了，总积分为：${user.points || 0}`,
          `-o  ${user.psn}`
        ].join('\n');
      }
    }

    // 连续签到逻辑
    let pointsAdd = 2;
    let lastSignDate = '';
    let signDays = 1;
    let breakSignTip = '';
    if (user.lastsign) {
      lastSignDate = new Date(user.lastsign).toISOString().slice(0, 10);
      const yesterday = new Date(now);
      yesterday.setDate(now.getDate() - 1);
      const yesterdayStr = yesterday.toISOString().slice(0, 10);
      if (lastSignDate === yesterdayStr) {
        pointsAdd = 4;
        signDays = (user.sign_days || 0) + 1;
      } else {
        if ((user.sign_days || 0) > 1) {
          breakSignTip = `上次连续签到${user.sign_days}天，本次已断签。`;
        }
        signDays = 1;
      }
    }

    // 每周首次签到赠送8积分
    let extraMsg = '';
    // 获取本周一日期
    const weekDay = now.getDay(); 
    const monday = new Date(now);
    monday.setDate(now.getDate() - weekDay + 1);
    const mondayStr = monday.toISOString().slice(0, 10);

    // 判断本周是否已领取
    let lastFreeDate = user.last_receive_points ? new Date(user.last_receive_points).toISOString().slice(0, 10) : '';
    let giveFreePoints = false;
    if (lastFreeDate < mondayStr) {
      giveFreePoints = true;
    }

    let newPoints = (user.points || 0) + pointsAdd;
    if (giveFreePoints) {
      newPoints += 0;
      extraMsg = '本周首次签到，已自动领取0积分！';
      await pool.query(
        'UPDATE user_psn SET last_receive_points = ? WHERE qq = ?',
        [now.toISOString().slice(0, 19).replace('T', ' '), user.qq]
      );
    }

    await pool.query(
      'UPDATE user_psn SET avatar = ?, points = ?, lastsign = ?, sign_days = ? WHERE qq = ?',
      [user.avatar, newPoints, now.toISOString().slice(0, 19).replace('T', ' '), signDays, user.qq]
    );

    return [
      `签到成功，积分+${pointsAdd}！${pointsAdd === 4 ? '获得双倍积分' : ''}`,
      `您的总积分为：${newPoints} ，连续签到${signDays}天。`,
      `\n-o  ${user.psn}`
    ].filter(Boolean);
  });

ctx.command('积分排名', '根据签到积分显示前5名')
  .action(async () => {
    // 查询积分前5
    const [rows] = await pool.query(
      'SELECT psn, points FROM user_psn WHERE psn IS NOT NULL ORDER BY points DESC LIMIT 5'
    ) as any[]
    if (!rows || rows.length === 0) return '暂无积分数据。'
    const list = rows.map((row, idx) =>
      `第${idx + 1}名：${row.psn}（积分：${row.points || 0}）`
    ).join('\n')
    return `-\n🏆 积分前五：\n${list}`
  })

    ctx.command('添加管理 <newAdmin>', '添加新的Bot管理员')
  .action(async ({ session }, newAdmin) => {
    const allowedId = ['2D41C47B285E7DB313E19D2D80F74828', 'F2E4CDBB835CD72BC71CB5CC4519D583', 'Alice'];

    if (allowedId.includes(session.userId)) {
      if (!newAdmin) {
        return '请提供要添加的管理员ID。';
      }

      if (AdminList.includes(newAdmin)) {
        return `管理员 ${newAdmin} 已经存在于列表中。`;
      }

      AdminList.push(newAdmin);
      return `管理员 ${newAdmin} 添加成功！当前管理员列表：${AdminList.join(', ')}`;
    } else {
      return '您无权添加管理员，请联系Bot所有者开通管理员权限。';
    }
  });
ctx.command('新增活动 <args:text>', '新增群活动（仅管理员可用）')
  .action(async ({ session }, args) => {
    if (!AdminList.includes(session.userId)) {
      return '您无权使用此指令。'
    }
    if (!args) {
      return '请依次提供报名表名称和活动文案，例如：/新增活动 活动表名 活动内容'
    }
    // 拆分参数，第一个为表名，后面为活动内容
    const [tableName, ...contentArr] = args.trim().split(/\s+/)
    const content = contentArr.join(' ')
    if (!tableName || !content) {
      return '请依次提供报名表名称和活动文案，例如：/新增活动 活动表名 活动内容'
    }
    if (content === '关闭') {
      current_hd = ''
      current_hd_table = ''
      return '活动已下架'
    }

    // 查询所有以 ".tableName" 结尾的表，找最大数字
const [tables] = await pool.query(
  `SHOW TABLES`
) as any[]
let maxIdx = 0
if (tables && tables.length > 0) {
  for (const row of tables) {
    const table = Object.values(row)[0] as string
    const match = table.match(/^(\d+)\./)
    if (match) {
      const num = parseInt(match[1])
      if (num > maxIdx) maxIdx = num
    }
  }
}
const idx = maxIdx + 1
const finalTableName = `${idx}.${tableName}`
current_hd_table = finalTableName
current_hd = content

    // 创建表
    await pool.query(
      `CREATE TABLE IF NOT EXISTS \`${finalTableName}\` (
        id INT PRIMARY KEY AUTO_INCREMENT,
        psn VARCHAR(64) NOT NULL,
        qq VARCHAR(32) NOT NULL,
        signup_time DATETIME DEFAULT CURRENT_TIMESTAMP
      )`
    )

    return `新增活动成功，现在的群内活动为：${current_hd}\n本次活动报名表：${current_hd_table}`
  })
ctx.command('报名', '报名当前群活动')
  .action(async ({ session }) => {
    if (!current_hd || current_hd === '关闭' || !current_hd_table) {
      return '现在群内暂无活动！'
    }
    const user = await getUserPSN(session.userId)
    if (!user || !user.psn) {
      return [
        `现在的群内活动为：${current_hd}`,
        '如需报名请@我绑定您的PSN（游戏内ID），例如：',
        '@德瑞博士 绑定 Dinghy_421',
        '（@德瑞博士需要手动@我，不能直接复制）'
      ].join('\n')
    }
    // 检查是否已报名
    const [rows] = await pool.query(
      `SELECT * FROM \`${current_hd_table}\` WHERE psn = ? OR qq = ?`,
      [user.psn, session.userId]
    ) as any[]
    if (rows && rows.length > 0) {
      return [
        `现在的群内活动为：${current_hd}`,
        user.psn,
        '您已报名成功，请准时参加！',
        "您可以随时通过“取消报名”指令取消报名。"
      ].join('\n')
    }
    // 插入报名
    await pool.query(
      `INSERT INTO \`${current_hd_table}\` (psn, qq) VALUES (?, ?)`,
      [user.psn, session.userId]
    )
    // 积分+50
    const newPoints = (user.points || 0) + 50;
    await pool.query(
      'UPDATE user_psn SET points = ? WHERE qq = ?',
      [newPoints, session.userId]
    );
    return [
      `现在的群内活动为：${current_hd}`,
      user.psn,
      '您已报名成功，请准时参加！',
      "您可以随时通过“取消报名”指令取消报名。",
      `本次报名奖励积分+50，当前积分：${newPoints}`
    ].join('\n')
  })

ctx.command('取消报名', '取消当前活动报名')
  .action(async ({ session }) => {
    if (!current_hd || current_hd === '关闭' || !current_hd_table) {
      return '现在群内暂无活动！'
    }
    const user = await getUserPSN(session.userId)
    if (!user || !user.psn) {
      return '您还未绑定PSN，无法取消报名。'
    }
    // 检查是否已报名
    const [rows] = await pool.query(
      `SELECT * FROM \`${current_hd_table}\` WHERE psn = ? OR qq = ?`,
      [user.psn, session.userId]
    ) as any[]
    if (!rows || rows.length === 0) {
      return '您当前未报名，无需取消。'
    }
    // 删除报名
    await pool.query(
      `DELETE FROM \`${current_hd_table}\` WHERE psn = ? OR qq = ?`,
      [user.psn, session.userId]
    )
    // 积分-50
    const newPoints = Math.max((user.points || 0) - 50, 0);
    await pool.query(
      'UPDATE user_psn SET points = ? WHERE qq = ?',
      [newPoints, session.userId]
    );
    return [
      '您已成功取消报名。',
      `本次取消报名扣除积分-50，当前积分：${newPoints}`
    ].join('\n');
  })

  ctx.command('查询报名', '查询当前活动已报名用户')
  .action(async () => {
    if (!current_hd_table) return '当前没有正在进行的活动。'
    const [rows] = await pool.query(
      `SELECT psn FROM \`${current_hd_table}\``
    ) as any[]
    if (!rows || rows.length === 0) return '当前活动还没有人报名。'
    const list = rows.map((row: any, idx: number) => `第${idx + 1}名：${row.psn}`).join('\n')
    return `当前活动已报名用户：\n${list}`
  })

  ctx.command('设置报名表 <table:text>', '设置当前活动报名表（仅管理员可用）')
  .action(async ({ session }, table) => {
    if (!AdminList.includes(session.userId)) {
      return '您无权使用此指令。'
    }
    if (!table) return '请提供报名表名称。'
    current_hd_table = table
    return `已将当前活动报名表设置为：${current_hd_table}`
  })
ctx.command('结束活动', '结束当前群活动（仅管理员可用）')
  .action(async ({ session }) => {
    if (!AdminList.includes(session.userId)) {
      return '您无权使用此指令。';
    }
    if (!current_hd || !current_hd_table) {
      return '当前没有正在进行的活动，无需结束。';
    }
    current_hd = '';
    current_hd_table = '';
    return '活动已结束，已关闭报名。';
  });
  // 新建组队请求
ctx.command('新建组队 <title:text>', '新建组队请求')
  .action(async ({ session }, title) => {
    if (!title) return '请提供队伍名称，例如：新建组队 GTA5抢劫队';
    const user = await getUserPSN(session.userId)
    if (!user || !user.psn) return '请先绑定PSN后再发起组队。';
    // 检查是否已发起过组队
    const [rows] = await pool.query(
      'SELECT * FROM team_requests WHERE owner_qq = ?', [session.userId]
    ) as any[]
    if (rows && rows.length > 0) return '您已发起过组队请求，请先删除原有请求（使用“删除组队”指令）。';
    await pool.query(
      'INSERT INTO team_requests (owner_psn, owner_qq, title, members) VALUES (?, ?, ?, ?)',
      [user.psn, session.userId, title, JSON.stringify([user.psn])]
    )
    return `组队请求已创建，房主：${user.psn}\n队伍名：${title}\n如需邀请队友，请让他们使用“加入组队 ${user.psn}”指令。`;
  })

// 查看所有组队请求
ctx.command('查看组队', '查看现有组队请求')
  .action(async () => {
    const [rows] = await pool.query('SELECT * FROM team_requests') as any[]
    if (!rows || rows.length === 0) return '当前没有组队请求。';
    return rows.map(row => {
      const members = JSON.parse(row.members || '[]')
      return `房主：${row.owner_psn}\n队伍名：${row.title}\n队员：${members.join('、')}\n加入指令：加入组队 ${row.owner_psn}`
    }).join('\n\n') + '\n\n如需加入队伍，请使用“加入组队 房主PSN”指令。';
  })

// 删除自己的组队请求
ctx.command('删除组队', '删除自己发起的组队请求')
  .action(async ({ session }) => {
    const user = await getUserPSN(session.userId)
    if (!user || !user.psn) return '请先绑定PSN。'
    const [rows] = await pool.query(
      'SELECT * FROM team_requests WHERE owner_qq = ?', [session.userId]
    ) as any[]
    if (!rows || rows.length === 0) return '您没有发起组队请求，无需删除。'
    await pool.query('DELETE FROM team_requests WHERE owner_qq = ?', [session.userId])
    return '您的组队请求已删除。'
  })

// 加入组队
ctx.command('加入组队 <owner_psn:text>', '加入指定房主的组队')
  .action(async ({ session }, owner_psn) => {
    if (!owner_psn) return '请提供房主的PSN，例如：加入组队 Dinghy_421';
    const user = await getUserPSN(session.userId)
    if (!user || !user.psn) return '请先绑定PSN。'
    // 查找目标队伍
    const [rows] = await pool.query(
      'SELECT * FROM team_requests WHERE owner_psn = ?', [owner_psn]
    ) as any[]
    if (!rows || rows.length === 0) return '未找到该房主的组队请求，请确认房主PSN是否正确。'
    const row = rows[0]
    let members = JSON.parse(row.members || '[]')
    if (members.includes(user.psn)) return '您已在该队伍中。'
    members.push(user.psn)
    await pool.query(
      'UPDATE team_requests SET members = ? WHERE id = ?',
      [JSON.stringify(members), row.id]
    )
    return `您已加入${owner_psn}的组队，当前队员：${members.join('、')}`
  })

// 查看我的组队状态
ctx.command('我的组队', '查看我参与的组队状态')
  .action(async ({ session }) => {
    const user = await getUserPSN(session.userId)
    if (!user || !user.psn) return '请先绑定PSN。'
    // 查询自己作为房主
    const [ownerRows] = await pool.query(
      'SELECT * FROM team_requests WHERE owner_qq = ?', [session.userId]
    ) as any[]
    // 查询自己作为队员
    const [memberRows] = await pool.query(
      'SELECT * FROM team_requests'
    ) as any[]
    const joined = memberRows.filter(row => {
      const members = JSON.parse(row.members || '[]')
      return members.includes(user.psn)
    })
    if ((!ownerRows || ownerRows.length === 0) && (!joined || joined.length === 0)) {
      return '您当前没有参与任何组队。'
    }
    let msg = ''
    if (ownerRows && ownerRows.length > 0) {
      const row = ownerRows[0]
      const members = JSON.parse(row.members || '[]')
      msg += `您是房主，队伍名：${row.title}\n队员：${members.join('、')}\n`
    }
    if (joined.length > 0) {
      msg += joined.filter(row => row.owner_qq !== session.userId).map(row => {
        const members = JSON.parse(row.members || '[]')
        return `参与队伍：${row.title}\n房主：${row.owner_psn}\n队员：${members.join('、')}`
      }).join('\n\n')
    }
    return msg.trim()
  })

ctx.command('创建抽奖 <num:number>', '创建抽奖活动（仅管理员可用）')
  .action(async ({ session }, num) => {
    if (!AdminList.includes(session.userId)) {
      return '您无权使用此指令。';
    }
    if (!num || num <= 0) return '请输入抽奖人数（正整数）。';
    CJQ = num;
    isCJ = 1;
    cj_idx += 1;
    cj_table = `choujiang${cj_idx}`;
    // 创建新表
    await pool.query(
      `CREATE TABLE IF NOT EXISTS \`${cj_table}\` (
        id INT PRIMARY KEY AUTO_INCREMENT,
        psn VARCHAR(64) NOT NULL,
        qq VARCHAR(32) NOT NULL,
        signup_time DATETIME DEFAULT CURRENT_TIMESTAMP
      )`
    );
    return `抽奖活动已创建，抽奖人数：${CJQ}，表名：${cj_table}`;
  });

ctx.command('抽奖', '参与抽奖')
  .action(async ({ session }) => {
    if (!isCJ || !cj_table) return '当前没有抽奖活动。';
    const user = await getUserPSN(session.userId);
    if (!user || !user.psn) return '请先绑定PSN后再参与抽奖。';
    // 检查是否已参与
    const [rows] = await pool.query(
      `SELECT * FROM \`${cj_table}\` WHERE psn = ? OR qq = ?`,
      [user.psn, session.userId]
    ) as any[];
    if (rows && rows.length > 0) return '您已参与抽奖，无需重复参与。';
    await pool.query(
      `INSERT INTO \`${cj_table}\` (psn, qq) VALUES (?, ?)`,
      [user.psn, session.userId]
    );
    return '抽奖参与成功！祝你好运！';
  });

ctx.command('开奖', '抽奖开奖（仅管理员可用）')
  .action(async ({ session }) => {
    if (!AdminList.includes(session.userId)) {
      return '您无权使用此指令。';
    }
    if (!isCJ || !cj_table) return '当前没有抽奖活动。';
    // 查询所有参与者
    const [rows] = await pool.query(
      `SELECT psn FROM \`${cj_table}\``
    ) as any[];
    if (!rows || rows.length === 0) return '没有参与者，无法开奖。';
    // 随机抽取CJQ个
    const shuffled = rows.map(r => r.psn).sort(() => Math.random() - 0.5);
    const winners = shuffled.slice(0, Math.min(CJQ, shuffled.length));
    isCJ = 0;
    return [
      `🎉 抽奖开奖！本次中奖人数：${winners.length}`,
      winners.map((psn, idx) => `第${idx + 1}位：${psn}`).join('\n')
    ].join('\n');
  });
ctx.command('祈愿奖品', '查看当前抽奖奖品及概率')
  .action(() => {
    const table = getLotteryTable(config);
    const list = table.map(item => {
      let desc = item.desc || '';
      if (item.type === 'points') desc = `获得${item.value}积分`;
      if (item.type === 'title') desc = '群头衔奖励';
      if (item.type === 'item' && !desc) desc = '游戏道具';
      return `【${item.name}】概率：${item.prob}% ${desc ? '—— ' + desc : ''}`;
    }).join('\n');
    return `当前抽奖奖品及概率如下：\n${list}`;
  });

ctx.command('祈愿 <count:number>', '消耗积分进行多次抽奖，仅显示各奖项获得次数')
  .action(async ({ session }, count) => {
    if (typeof count !== 'number' || isNaN(count)) {
      return '请输入祈愿次数（手动@德瑞博士 祈愿 祈愿次数）';
    }
    count = Math.max(1, Math.floor(count));
    if (count <= 0) return '祈愿次数必须为正整数。';

    let user = await getUserPSN(session.userId);
    if (!user) {
      await pool.query(
        'INSERT INTO user_psn (qq, points, sign_days) VALUES (?, 0, 0)',
        [session.userId]
      );
      user = await getUserPSN(session.userId);
    }

    // 获取抽奖记录
    let record = await getLotteryRecord(session.userId);

    // 判断是否新的一天
    const now = new Date();
    now.setHours(now.getHours() + 8);
    const todayStr = now.toISOString().slice(0, 10);

    let isFirstSingleDrawToday = false;
    if (count === 1 && record.lastDate !== todayStr) {
      isFirstSingleDrawToday = true;
    }

    // 计算消耗积分
    let cost;
    const tenTimes = Math.floor(count / 10);
    const singleTimes = count % 10;
    cost = tenTimes * 40 * 1 + singleTimes * 4;
    if (isFirstSingleDrawToday) {
      cost = 2; // 首次单抽减半
    }

    if ((user.points || 0) < cost) {
      return `积分不足，当前${user.points || 0}分，需要${cost}积分。`;
    }

    // 统计本次获得
    let totalPoints = 0;
    let sGot = false, ssrGot = false, titleGot = false, hiddenTitleGot = false;
    let sName = config.sName, ssrName = config.ssrName;
    let titleName = '自定义群头衔', hiddenTitleName = '隐藏群头衔';
    for (let i = 0; i < count; i++) {
      record.total += 1;
      record.sGuarantee += 1;
      record.smallGuarantee += 1;
      const result = getLotteryResult(record, config);
      if (result.sGuarantee) {
        sGot = true;
        record.sGuarantee = 0;
        record.smallGuarantee = 0;
      } else if (result.smallGuarantee) {
        record.smallGuarantee = 0;
      }
      if (result.type === 'points') {
        totalPoints += result.value || 0;
      } else if (result.name === sName) {
        sGot = true;
      } else if (result.name === ssrName) {
        ssrGot = true;
      } else if (result.name === titleName) {
        titleGot = true;
      } else if (result.name === hiddenTitleName) {
        hiddenTitleGot = true;
      }
    }

    // 更新数据库抽奖记录
    await updateLotteryRecord(
      session.userId,
      record.total,
      (record.today || 0) + count,
      todayStr,
      record.sGuarantee,
      record.smallGuarantee
    );

    // 积分结算
    const newPoints = (user.points || 0) - cost + totalPoints;
    await pool.query(
      'UPDATE user_psn SET points = ? WHERE qq = ?',
      [newPoints, session.userId]
    );

    // 生成结果文本
    let resultMsg = '';
    const rewardArr = [];
    if (sGot) rewardArr.push(sName);
    if (ssrGot) rewardArr.push(ssrName);
    if (titleGot) rewardArr.push(titleName);
    if (hiddenTitleGot) rewardArr.push(hiddenTitleName);
    if (rewardArr.length) {
      resultMsg = `恭喜获得${rewardArr.join('、')}`;
    }
    if (!resultMsg && totalPoints > 0) {
      resultMsg = `啥也没有，但是积分+${totalPoints}`;
    }
    if (!resultMsg) {
      resultMsg = '啥也没有';
    }
    // 如果有积分且也有大奖，补充积分
    if (rewardArr.length && totalPoints > 0) {
      resultMsg += `，积分+${totalPoints}`;
    }

    return [
      `消耗${cost}分，剩余${newPoints}分`,
      resultMsg,
    ].filter(Boolean).join('\n');
      });

  ctx.command('查看总概率', '显示当前所有奖品概率之和')
  .action(({ }, ) => {
    const totalProb =
      config.sProb +
      config.ssrProb +
      config.titleProb +
      config.hiddenTitleProb +
      config.points16Prob +
      config.points8Prob +
      config.points4Prob +
      config.points2Prob +
      config.points1Prob;
    return `当前总概率为：${totalProb}%`;
  });
ctx.command('祈愿期望', '查看S级奖励、SSR奖励和积分的期望值')
  .action(() => {
    // S级奖励期望（带概率提升/保底）
    function expectedDrawsWithStepPity(config: LotteryConfig) {
      const N = config.sGuaranteeCount;
      const step = config.sProbStep / 100;
      const p0 = config.sProb / 100;
      const start = N - config.smallGuaranteeCount * 3;

      let expected = 0;
      let probNotGet = 1;

      for (let k = 1; k <= N; ++k) {
        let pk = p0;
        if (k >= start) {
          pk = p0 + step * (k - start + 1);
        }
        if (k < N) {
          expected += k * probNotGet * pk;
          probNotGet *= (1 - pk);
        } else {
          expected += k * probNotGet;
        }
      }
      return expected;
    }

    // SSR奖励期望（无保底，直接1/概率）
    function expectedDrawsSSR(config: LotteryConfig) {
      return config.ssrProb > 0 ? (100 / config.ssrProb) : 0;
    }

    // 单次获得积分的期望
    function expectedPointsPerDraw(config: LotteryConfig) {
      let sum = 0;
      if (config.points16Prob) sum += (config.points16Prob / 100) * 16;
      if (config.points8Prob) sum += (config.points8Prob / 100) * 8;
      if (config.points4Prob) sum += (config.points4Prob / 100) * 4;
      if (config.points2Prob) sum += (config.points2Prob / 100) * 2;
      if (config.points1Prob) sum += (config.points1Prob / 100) * 1;
      return sum;
    }

    const sExp = expectedDrawsWithStepPity(config).toFixed(2);
    const ssrExp = expectedDrawsSSR(config).toFixed(2);
    const pointExp = expectedPointsPerDraw(config).toFixed(2);

    return [
      `🎲 当前祈愿期望值：`,
      `S级奖励期望祈愿次数：${sExp} 次`,
      `SSR奖励期望祈愿次数：${ssrExp} 次`,
      `单次祈愿获得积分的期望值：${pointExp} 积分`
    ].join('\n');
  });



  ctx.command('祈愿统计', '查看S级奖励、SSR奖励、积分期望值及总概率')
  .action(() => {
    // S级奖励期望（带概率提升/保底）
    function expectedDrawsWithStepPity(config: LotteryConfig) {
      const N = config.sGuaranteeCount;
      const step = config.sProbStep / 100;
      const p0 = config.sProb / 100;
      const start = N - config.smallGuaranteeCount * 3;

      let expected = 0;
      let probNotGet = 1;

      for (let k = 1; k <= N; ++k) {
        let pk = p0;
        if (k >= start) {
          pk = p0 + step * (k - start + 1);
        }
        if (k < N) {
          expected += k * probNotGet * pk;
          probNotGet *= (1 - pk);
        } else {
          expected += k * probNotGet;
        }
      }
      return expected;
    }

    // SSR奖励期望（无保底，直接1/概率）
    function expectedDrawsSSR(config: LotteryConfig) {
      return config.ssrProb > 0 ? (100 / config.ssrProb) : 0;
    }

    // 单次获得积分的期望
    function expectedPointsPerDraw(config: LotteryConfig) {
      let sum = 0;
      if (config.points16Prob) sum += (config.points16Prob / 100) * 16;
      if (config.points8Prob) sum += (config.points8Prob / 100) * 8;
      if (config.points4Prob) sum += (config.points4Prob / 100) * 4;
      if (config.points2Prob) sum += (config.points2Prob / 100) * 2;
      if (config.points1Prob) sum += (config.points1Prob / 100) * 1;
      return sum;
    }

    // 总概率
    const totalProb =
      (config.sProb || 0) +
      (config.ssrProb || 0) +
      (config.titleProb || 0) +
      (config.hiddenTitleProb || 0) +
      (config.points16Prob || 0) +
      (config.points8Prob || 0) +
      (config.points4Prob || 0) +
      (config.points2Prob || 0) +
      (config.points1Prob || 0);

    const sExp = expectedDrawsWithStepPity(config).toFixed(2);
    const ssrExp = expectedDrawsSSR(config).toFixed(2);
    const pointExp = expectedPointsPerDraw(config).toFixed(2);

    return [
      `🎲 当前祈愿统计：`,
      `S级奖励期望祈愿次数：${sExp} 次`,
      `SSR奖励期望祈愿次数：${ssrExp} 次`,
      `单次祈愿获得积分的期望值：${pointExp} 积分`,
      `所有奖品概率之和：${totalProb}%`
    ].join('\n');
      });

    ctx.command("test").action(async ({ session }) => {
    await session.qq.sendMessage(session.channelId, {
      msg_type: 2,
      msg_id: session.messageId,
      markdown: {
        custom_template_id: "102693473_1754978662",
        params: [
        { key: 'title', values: ['MD模板最终测试'] },
        { key: 'subtitle', values: ['结合文档和实践的最终方案'] },
        { key: 'content_intro', values: ['这是一个简介部分。'] },
        { key: 'content_list', values: ['> 列表项1\n> 列表项2'] },
        { key: 'img_url', values: ['https://www.baidu.com/img/PCtm_d9c8750bed0b3c7d089fa7d55720d6cf.png'] },
        { key: 'footer', values: ['如果成功，则此为正确格式。'] }
      ],
      },
    });
  });

      
}
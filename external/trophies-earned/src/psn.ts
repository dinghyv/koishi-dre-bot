import {
    exchangeNpssoForAccessCode,
    exchangeAccessCodeForAuthTokens,
    makeUniversalSearch,
    getUserFriendsAccountIds
    
  } from 'psn-api';
  import { checkLoginStatus } from './utils/auth';
import { pool } from '../../trophies-earned/src/db'

  let accessToken: string;
  let refreshToken: string;
  export let authTokens: any;
  
 /**
 * 初始化 PSN 登录流程。
 * @param npsso - 用户的 NPSSO 令牌。
 */

 let npssoCache = ''; // 用于保存当前npsso
 
 
 export async function initPSN(npsso: string) {
  npssoCache = npsso;
  try {
    const accessCode = await exchangeNpssoForAccessCode(npsso);
    authTokens = await exchangeAccessCodeForAuthTokens(accessCode);
    accessToken = authTokens.accessToken;
    refreshToken = authTokens.refreshToken;

    const status = await checkLoginStatus(accessToken);
    if (!status.ok) {
      throw new Error('登录验证失败，请检查 NPSSO 是否正确。');
    }
    const now = new Date();
    now.setHours(now.getHours() + 8); // 转为北京时间
    console.log(`[${now.toISOString().replace('T', ' ').substring(0, 19)}] ✅ 登录成功，好友数量：${status.friendCount}`);
  } catch (error) {
    console.error('初始化 PSN 登录失败：', error);
  }
}

// 定时检查登录状态并自动重登
setInterval(async () => {
  if (npssoCache) {
    console.log('定时任务：每30分钟自动重新登录PSN...');
    await initPSN(npssoCache);
  } else {
    console.warn('未检测到npssoCache，无法自动重新登录PSN。');
  }
}, 1800000);// 1800秒检查一次

import { getUserTitles, getTitleTrophies, getUserTrophiesEarnedForTitle } from 'psn-api';

/**
 * 获取指定 PSN 用户 GTA5 奖杯完成情况
 * @param psnId PSN 用户名
 * @returns 完成数/总数
 */


export async function getAllGameTitlesText(accountId: string, psn: string) {
  const titles = await getUserTitles({ accessToken }, accountId);
  if (!titles.trophyTitles || !Array.isArray(titles.trophyTitles)) {
    return {
      text: '未能获取您绑定的PSN：' + psn + '的游戏列表。请开放您的隐私设置为所有人可见',
      gta5TrophyCount: 0,
      gta5Platinum: 0,
    };
  }
  let gta5ps5Text = '';
  let gta5TrophyCount = 0;
  let gta5Platinum = 0;
  const baijinGames: string[] = [];

  titles.trophyTitles.forEach(title => {
    const total = (title.definedTrophies?.bronze || 0)
      + (title.definedTrophies?.silver || 0)
      + (title.definedTrophies?.gold || 0)
      + (title.definedTrophies?.platinum || 0);
    const earned = (title.earnedTrophies?.bronze || 0)
      + (title.earnedTrophies?.silver || 0)
      + (title.earnedTrophies?.gold || 0)
      + (title.earnedTrophies?.platinum || 0);
    const isPlatinum = (title.earnedTrophies?.platinum || 0) >= 1;

    // 只处理PS5平台的GTA5
    if (title.trophyTitleName === 'Grand Theft Auto V' && title.trophyTitlePlatform === 'PS5') {
      gta5ps5Text = `您绑定的PSN为：${psn} \n\n ----------\n \n🔴 您GTA5游戏奖杯进度为：\n ${earned}/${total}，${isPlatinum ? '已获得全部奖杯😎' : ' 请再接再厉😊'}`;
      gta5TrophyCount = earned;
      if (isPlatinum) gta5Platinum = 1;
    } else if (isPlatinum) {
      baijinGames.push(title.trophyTitleName);
    }
  });

  let result = gta5ps5Text || '未找到您的PS5平台GTA5奖杯数据。';

  // 立即获取并拼接特殊奖杯提示
  const specialStatus = await getGTA5SpecialTrophyStatus(accountId);
  if (specialStatus) {
    result += `\n\n${specialStatus}`;
  }

  if (baijinGames.length > 0 && gta5Platinum == 0) {
    result += ` \n\n ----------\n \n🔴 全部游戏完成情况：\n已白金的游戏：${baijinGames.join('，')}\n总数：${baijinGames.length}`;
  }
  if (baijinGames.length > 0 && gta5Platinum == 1) {
    result += ` \n\n ----------\n \n🔴 全部游戏完成情况：\n已白金的游戏：GTA5、${baijinGames.join('，')}\n总数：${baijinGames.length + 1}`;
  }
  if (baijinGames.length === 0 && gta5Platinum == 1) {
    result += ` \n\n ----------\n \n🔴 全部游戏完成情况：\n已白金的游戏：GTA5 \n总数：1`;
  }

  return {
    text: result,
    gta5TrophyCount,
    gta5Platinum,
  };
}

export async function getGTA5SpecialTrophyStatus(accountId: string) {
  const gta5TitleId = 'NPWR21647_00'; // PS5版GTA5

  // 1. 获取完整奖杯信息（含名称和trophyId）
  const titleTrophies = await getTitleTrophies({ accessToken }, gta5TitleId, "all");
  if (!titleTrophies.trophies || !Array.isArray(titleTrophies.trophies)) {
    return '无法获取GTA5奖杯详情数据。';
  }

  // 2. 获取用户已获得奖杯的 trophyId
  const userTrophies = await getUserTrophiesEarnedForTitle(
    { accessToken },
    accountId,
    gta5TitleId,
    "all"
  );
  if (!userTrophies.trophies || !Array.isArray(userTrophies.trophies)) {
    return '无法获取GTA5奖杯数据，可能是隐私设置未开放。';
  }
  const earnedIds = userTrophies.trophies.filter(t => t.earned).map(t => t.trophyId);

  // 3. 目标奖杯名与提示映射
  const trophyMap: Record<string, string> = {
    'Elitist': '-您已完成全部末日豪劫精英挑战😍',
    'Masterminds': '-您已完成全部末日豪劫犯罪之神挑战😁',
    'Career Criminal': '-您已完成故事模式100%进度🤩',
    'Solid Gold, Baby!': '-您已完成全线下模式70枚金牌❤️',
    'Show Off': '-您已完成全部特技跳跃😲',
    'Close Shave': '-您已完成全部穿桥侧飞挑战🫢',
    'Kifflom!': '-您在故事模式中找寻到了内心👻',
  };

  // 4. 遍历奖杯，判断是否获得
  const result: string[] = [];
  for (const [trophyName, message] of Object.entries(trophyMap)) {
    const trophy = titleTrophies.trophies.find(t => t.trophyName === trophyName);
    if (trophy && earnedIds.includes(trophy.trophyId)) {
      result.push(message);
    }
  }

  return result.length ? result.join('\n') : '';
}

export async function getUserBasicInfo(psn: string): Promise<{
  firstName?: string,
  lastName?: string,
  avatarUrl?: string,
  profilePicUrl?: string,
  mutualFriendsCount?: number,
  country?: string,
  language?: string,
  isPsPlus?: boolean
}> {
  if (!accessToken) return {};
  try {
    const result = await makeUniversalSearch({ accessToken }, psn, "SocialAllAccounts");
    const social = result?.domainResponses?.find(r => r.domain === 'SocialAllAccounts');
    // 精确查找 onlineId 匹配的用户
    const user = social?.results?.find((item: any) =>
      item?.socialMetadata?.onlineId?.toLowerCase() === psn.toLowerCase()
    )?.socialMetadata as any;
    return {
      firstName: user?.firstName,
      lastName: user?.lastName,
      avatarUrl: user?.avatarUrl,
      profilePicUrl: user?.profilePicUrl,
      mutualFriendsCount: user?.mutualFriendsCount,
      country: user?.country,
      language: user?.language,
      isPsPlus: user?.isPsPlus,
    };
  } catch {
    return {};
  }
}

// 循环获取全部好友数量
export async function getAllFriendsCount(authorization: { accessToken: string }, accountId: string): Promise<number | undefined> {
  try {
    const res = await getUserFriendsAccountIds(authorization, accountId);
    return res?.totalItemCount ?? undefined;
  } catch {
    return undefined;
  }
}

import { getBasicPresence } from 'psn-api';

// 获取用户在线状态
export async function getUserOnlineStatus(authorization: { accessToken: string }, accountId: string): Promise<{
  availability?: string,
  platform?: string,
  lastOnlineDate?: string
}> {
  try {
    const res = await getBasicPresence(authorization, accountId);
    return {
      availability: res?.basicPresence?.availability,
      platform: res?.basicPresence?.primaryPlatformInfo?.platform,
      lastOnlineDate: res?.basicPresence?.primaryPlatformInfo?.lastOnlineDate,
    };
  } catch {
    return {};
  }
}

import { getUserPlayedGames } from 'psn-api';

// 获取最近游玩的前5个游戏及总数，时间转为北京时间
export async function getRecentPlayedGames(authorization: { accessToken: string }, accountId: string): Promise<string> {
  try {
    const res = await getUserPlayedGames(authorization, accountId);
    if (!res?.titles?.length) return '未获取到最近游玩数据。';
    const list = res.titles.slice(0, 3).map((item: any, idx: number) => {
      // 转北京时间
      const first = item.firstPlayedDateTime ? new Date(item.firstPlayedDateTime) : undefined;
      const last = item.lastPlayedDateTime ? new Date(item.lastPlayedDateTime) : undefined;
      if (first) first.setHours(first.getHours() + 8);
      if (last) last.setHours(last.getHours() + 8);
      return [
        `【${idx + 1}】${item.name || item.localizedName || '未知游戏'}`,
        first ? `首次游玩：${first.toISOString().replace('T', ' ').substring(0, 19)}` : '',
        last ? `上次游玩：${last.toISOString().replace('T', ' ').substring(0, 19)}` : ''
      ].filter(Boolean).join('\n');
    });
    return `最近游玩（一共玩过${res.totalItemCount ?? list.length}个游戏）：\n` + list.join('\n\n');
  } catch {
    return '';
  }
}

import { getUserTrophyProfileSummary } from 'psn-api';

// 获取奖杯等级和奖杯数量
export async function getTrophySummary(authorization: { accessToken: string }, accountId: string): Promise<{
  trophyLevel?: number,
  earnedTrophies?: {
    bronze: number,
    silver: number,
    gold: number,
    platinum: number
  }
}> {
  try {
    const res = await getUserTrophyProfileSummary(authorization, accountId);
    return {
      trophyLevel: res?.trophyLevel ? Number(res.trophyLevel) : undefined,
      earnedTrophies: res?.earnedTrophies,
    };
  } catch {
    return {};
  }
}

function printRunningStatus() {
  const now = new Date();
  now.setHours(now.getHours() + 8); // 转为北京时间
  console.log(`[${now.toISOString().replace('T', ' ').substring(0, 19)}] 德瑞博士机器人正在运行......`);
}

setInterval(printRunningStatus, 30000);

import fs from 'fs'
import path from 'path'

export function saveSessionAndUserInfo(session: any) {
  const cachePath = path.resolve(__dirname, 'info_cache.txt');
  fs.writeFileSync(cachePath, JSON.stringify(session, null, 2), { encoding: 'utf-8' });

  // 从 info_cache.txt 读取并提取 id 和 avatar
  const cacheContent = fs.readFileSync(cachePath, { encoding: 'utf-8' });
  let id = '', avatar = '';
  try {
    const cacheObj = JSON.parse(cacheContent);
    const user = (cacheObj as any).user || {};
    id = user.id || '';
    avatar = user.avatar || '';
  } catch (e) {
    return;
  }

  // 保存提取结果到 userinfo.txt
  const filePath = path.resolve(__dirname, 'userinfo.txt');
  fs.writeFileSync(filePath, JSON.stringify({ id, avatar }, null, 2), { encoding: 'utf-8' });
}

export async function getAvatar() {
  const filePath = path.resolve(__dirname, 'userinfo.txt');
  let id = '', avatar = '';
  try {
    const content = fs.readFileSync(filePath, { encoding: 'utf-8' });
    const obj = JSON.parse(content);
    id = obj.id || '';
    avatar = obj.avatar || '';
  } catch (e) {
    console.error('读取 userinfo.txt 失败:', e);
    return;
  }

  if (!id || !avatar) return;

  // 只更新 avatar 字段，不处理 points 和 lastsign
  await pool.query(
    'UPDATE user_psn SET avatar = ? WHERE qq = ?',
    [avatar, id]
  );

  
}
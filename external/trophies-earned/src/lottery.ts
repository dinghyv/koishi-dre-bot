import { Schema } from 'koishi'
import { pool } from './db'

// 可配置参数（用于 Koishi 网页设置）
export interface LotteryConfig {
  sName: string
  sDesc: string
  sProb: number
  sGuaranteeCount: number
  sProbStep: number
  ssrName: string
  ssrDesc: string
  ssrProb: number
  titleProb: number
  hiddenTitleProb: number
  points16Prob: number
  points8Prob: number
  points4Prob: number
  points2Prob: number
  points1Prob: number
  smallGuaranteeCount: number
}

export const Config: Schema<LotteryConfig> = Schema.object({
  sName: Schema.string().default('S级奖励').description('S级奖励名称'),
  sDesc: Schema.string().default('（适用大保底）游戏道具').description('S级奖励描述'),
  sProb: Schema.number().default(0.6).description('S级奖励基础概率（%）'),
  sGuaranteeCount: Schema.number().default(90).description('S级奖励大保底次数'),
  sProbStep: Schema.number().default(4.97).description('S级奖励每次提升概率（%）'),
  ssrName: Schema.string().default('SSR级奖励').description('SSR级奖励名称'),
  ssrDesc: Schema.string().default('游戏道具').description('SSR级奖励描述'),
  ssrProb: Schema.number().default(0.1).description('SSR级奖励概率（%）'),
  titleProb: Schema.number().default(10).description('自定义群头衔概率（%）'),
  hiddenTitleProb: Schema.number().default(1.3).description('隐藏群头衔概率（%）'),
  points16Prob: Schema.number().default(1).description('积分+16概率（%）'),
  points8Prob: Schema.number().default(5).description('积分+8概率（%）'),
  points4Prob: Schema.number().default(14).description('积分+4概率（%）'),
  points2Prob: Schema.number().default(48).description('积分+2概率（%）'),
  points1Prob: Schema.number().default(20).description('积分+1概率（%）'),
  smallGuaranteeCount: Schema.number().default(10).description('小保底次数'),
})

// 动态奖品表生成函数
export function getLotteryTable(config: LotteryConfig) {
  return [
    { name: config.sName, desc: config.sDesc, type: 'item', prob: config.sProb, sGuarantee: true },
    { name: config.ssrName, desc: config.ssrDesc, type: 'item', prob: config.ssrProb },
    { name: '自定义群头衔', type: 'title', prob: config.titleProb },
    { name: '隐藏群头衔', type: 'title', prob: config.hiddenTitleProb },
    { name: '积分+16', type: 'points', value: 16, prob: config.points16Prob },
    { name: '积分+8', type: 'points', value: 8, prob: config.points8Prob, smallGuarantee: true },
    { name: '积分+4', type: 'points', value: 4, prob: config.points4Prob },
    { name: '积分+2', type: 'points', value: 2, prob: config.points2Prob },
    { name: '积分+1', type: 'points', value: 1, prob: config.points1Prob },
  ];
}

// 获取用户抽奖记录
export async function getLotteryRecord(qq: string) {
  const [rows] = await pool.query(
    'SELECT lottery_total, lottery_today, lottery_last_date, lottery_s_guarantee, lottery_small_guarantee FROM user_psn WHERE qq = ?',
    [qq]
  );
  const row = (rows as any)[0] || {};
  return {
    total: row.lottery_total || 0,
    today: row.lottery_today || 0,
    lastDate: row.lottery_last_date || '',
    sGuarantee: row.lottery_s_guarantee || 0,
    smallGuarantee: row.lottery_small_guarantee || 0,
  };
}

// 更新用户抽奖记录
export async function updateLotteryRecord(
  qq: string,
  total: number,
  today: number,
  lastDate: string,
  sGuarantee: number,
  smallGuarantee: number
) {
  await pool.query(
    `UPDATE user_psn SET
      lottery_total = ?,
      lottery_today = ?,
      lottery_last_date = ?,
      lottery_s_guarantee = ?,
      lottery_small_guarantee = ?
    WHERE qq = ?`,
    [total, today, lastDate, sGuarantee, smallGuarantee, qq]
  );
}

// 获取抽奖结果（含保底机制）
export function getLotteryResult(
  record: { sGuarantee: number, smallGuarantee: number },
  config: LotteryConfig
): { name: string, type: string, value?: number, sGuarantee?: boolean, smallGuarantee?: boolean } {
  const table = getLotteryTable(config);

  // 1. S级硬保底优先
  if (record.sGuarantee >= config.sGuaranteeCount - 1) {
    return { name: config.sName, type: 'item', sGuarantee: true };
  }

  // 2. S级概率提升
  let sProb = config.sProb;
  if (record.sGuarantee >= (config.sGuaranteeCount - config.smallGuaranteeCount)) {
    sProb += config.sProbStep * (record.sGuarantee - (config.sGuaranteeCount - config.smallGuaranteeCount*3 - 1));
  }

  // 3. 小保底
  let mustSmallGuarantee = false;
  if (record.smallGuarantee >= config.smallGuaranteeCount - 1) {
    mustSmallGuarantee = true;
  }
  let pool = table.map(item => {
    if (item.sGuarantee) return { ...item, prob: sProb };
    return item;
  });
  if (mustSmallGuarantee) {
    pool = pool.filter(item => item.smallGuarantee || item.sGuarantee);
  }

  // 4. 概率抽取
  const totalProb = pool.reduce((sum, item) => sum + item.prob, 0);
  const rand = Math.random() * totalProb;
  let sum = 0;
  for (const item of pool) {
    sum += item.prob;
    if (rand < sum) {
      return item;
    }
  }
  // 如果概率总和为0或未命中任何奖品，返回“谢谢参与”
  return { name: '谢谢参与', type: 'none' };
}
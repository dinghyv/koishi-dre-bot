import mysql from 'mysql2/promise';

export const pool = mysql.createPool({
    host: '117.72.208.22',
    port: 3306,
    user: 'psn-bot',
    password: 'xrnxXETQtpb35nDF',
    database: 'psn-bot',
    waitForConnections: true,
    connectionLimit: 10,
  });

// 查询
export async function getUserPSN(qq: string) {
  const [rows] = await pool.query('SELECT * FROM user_psn WHERE qq = ?', [qq]);
  return (rows as any)[0];
}

// 绑定
export async function setUserPSN(qq: string, psn: string, accountId: string) {
  await pool.query(
    'UPDATE user_psn SET psn = ?, accountId = ? WHERE qq = ?',
    [psn, accountId, qq]
  );
  // 如果没有记录则插入新用户（保留积分等字段默认值）
  const user = await getUserPSN(qq);
  if (!user) {
    await pool.query(
      'INSERT INTO user_psn (qq, psn, accountId, points, sign_days) VALUES (?, ?, ?, 0, 0)',
      [qq, psn, accountId]
    );
  }
}

export async function setRanking(
  psn: string,
  gta5TrophyCount: number,
  gta5Platinum: boolean,
  platinum: number,
  total: number,
  trophyLevel: number
) {
  await pool.query(
    'REPLACE INTO ranking (psn, gta5_trophy_count, gta5_platinum, platinum, total, trophy_level) VALUES (?, ?, ?, ?, ?, ?)',
    [psn, gta5TrophyCount, gta5Platinum ? 1 : 0, platinum, total, trophyLevel]
  );
}

export async function getAllRanking() {
  const [rows] = await pool.query('SELECT * FROM ranking');
  return rows as any[];
}

export async function setUserQQSocial(
  qq: string,
  avatar: string,
  points: number,
  lastsign: string | null,
  psn: string
) {
  await pool.query(
    'UPDATE user_psn SET avatar = ?, points = ?, lastsign = ?, psn = ? WHERE qq = ?',
    [avatar, points, lastsign, psn, qq]
  );
}
export async function updateLotteryInfo(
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
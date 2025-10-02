import axios from 'axios'

/**
 * 输入qq号，返回头像链接和注册信息（去除status字段）
 */
export async function getQQInfo(qq: string) {
  // 头像链接
  const avatar = `https://www.showdev.me/api/qqbirthday?qq=${qq}&type=avatar`;

  // 获取注册信息
  const url = `https://www.showdev.me/api/qqbirthday?qq=${qq}&type=birthday`;
  const res = await axios.get(url);
  const data = res.data;

  // 去除status字段，只返回其他内容
  const { status, ...info } = data;

  return {
    avatar,
    ...info
  };
}
export async function getQQVipInfo(qq: string) {
    const url = `https://api.t1qq.com/api/v1/qq/qqlevel?key=mw7y38MZShdhOTLCx1dzRrCvQ4&qq=${qq}`;
    const res = await axios.get(url);
    const data = res.data?.data || {};
    return {
      iVip: data.iVip,
      iVipLevel: data.iVipLevel,
    };
  }
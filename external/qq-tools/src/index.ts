import { Context, Schema } from 'koishi'
import { getQQInfo, getQQVipInfo } from './api'
import { h } from 'koishi'
export function apply(ctx: Context) {
  ctx.command('查询QQ号 <qq:string>', '查询QQ信息')
    .action(async (_, qq) => {
      if (!qq) return '请输入要查询的QQ号。如查QQ 123456';
      try {
        const info = await getQQInfo(qq);
        if (!info.reg_time) return '未查询到该QQ的注册信息。';

        // 计算使用时长
        const regDate = new Date(info.reg_time.replace(/-/g, '/'));
        const now = new Date();
        let years = now.getFullYear() - regDate.getFullYear();
        let months = now.getMonth() - regDate.getMonth();
        let days = now.getDate() - regDate.getDate();
        if (days < 0) {
          months -= 1;
          days += new Date(now.getFullYear(), now.getMonth(), 0).getDate();
        }
        if (months < 0) {
          years -= 1;
          months += 12;
        }
        const duration = `${years > 0 ? years + '年' : ''}${months > 0 ? months + '月' : ''}${days > 0 ? days + '日' : ''}`;

        // 查询会员信息
        const vip = await getQQVipInfo(qq);

        let vipText = '';
        if (vip.iVip === '1') {
          vipText = `您是QQ会员，会员等级为${vip.iVipLevel}`;
        }

        let warnText='以上信息仅供参考，实际信息可能有所不同。'

        return [
          h.image(info.avatar),
          `-\n昵称：${info.nickname}`,
          `QQ号：${info.user_id}`,
          `注册日期：${info.reg_time}`,
          `使用时长：${duration || '不足1天'}`,
          `QQ等级：${info.qqLevel}`,
          vipText,
          warnText
        ].filter(Boolean).join('\n');
      } catch (e) {
        return '查询失败，请检查QQ号或稍后再试。';
      }
    });

    ctx.command('龙图').action(async ({session},...args)=>{
      await session.send((h('image',{ url: 'https://oiapi.net/API/FunBoxEmoji' })));
    
    });
}
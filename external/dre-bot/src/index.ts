import { h } from "koishi"
export const name = "德瑞Bot"

let CCPSN = 'Anawack10p5'
let BotUp = 0
let BotPSN = ''
const commandCooldownMap = new Map<string, number>();
const botStatusCountMap = new Map<string, { count: number, time: number }>();
const AdminList: string[] = ["2D41C47B285E7DB313E19D2D80F74828", "3F94287E920933C2A01D2F54DAAB2F41","A8AD79C7E0C81A1999F0B06195AE3FFB","5BF0ECD508300A948B6C68D5A62AC259","F2E4CDBB835CD72BC71CB5CC4519D583"];
let ad = '';
/**
 * 检查冷却时间
 * @param userId 用户ID
 * @param command 指令名
 * @param cooldown 冷却秒数
 * @returns 返回true表示冷却中，false表示可用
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
export async function apply(ctx){
  
  ctx.command('DreOut').action(async ({ session }, ...args) => {
    if (AdminList.includes(session.userId)) {
      await session.send('德瑞Bot已下线');
      BotUp = 0;
    } else {
      await session.send('仅限管理员可使用本功能');
    }
  });
  
  ctx.command('获取ID').action(async ({session},...args)=>{
    await session.send('您的ID：');
    await session.send((session.userId));
    await session.send('您的群组的ID：');
    await session.send((session.guildId));
  
  });
  
  ctx.command('DreUp').action(async ({ session }, ...args) => {
    if (AdminList.includes(session.userId)) {
      let psn = args[0];
      BotPSN = psn;
      await session.send(('德瑞Bot已上线！PSN ID为：' + String(BotPSN)));
      BotUp = 1;
    } else {
      await session.send('仅限管理员可使用本功能');
    }
  });
  
  ctx.command('Bot状态').action(async ({session}, ...args) => {
  const allowedGuilds = [
    '313EFD93823C773AAAD0D365F15383B1',
    '1CB5FE56432F9DAE000DAFCD891F3E6D',
    '3AC3EBA6E5AEC2FAD1A0E01575F3B217'
  ]
  // 判断群ID
  if (!allowedGuilds.includes(session.guildId)) {
    return '暂时不在本群提供德瑞Bot。有需要请自行前往哔哩哔哩等平台获取！'
  }

  const userId = session.userId
  const now = Date.now()
  const windowMs = 30 * 60 * 1000 // 30分钟

  // 检查并更新次数
  let record = botStatusCountMap.get(userId)
  if (!record || now - record.time > windowMs) {
    // 新周期，重置
    record = { count: 1, time: now }
    botStatusCountMap.set(userId, record)
  } else {
    record.count += 1
    botStatusCountMap.set(userId, record)
  }

  // 超过2次直接拒绝
  if (record.count > 2) {
    return // 不回复任何内容 
  }

  const cooldown = isInCooldown(session.userId, 'Bot状态', 600);
  if (cooldown) {
    const msg = `查询德瑞Bot在线情况的CD为10分钟，请${cooldown}秒后再试。`
    const messageId = await session.send(msg + '\n(30分钟内反复查询两次以上Bot会屏蔽您哦，不要反复查询增加本Bot服务器压力，上线会通知的~)');
    setTimeout(() => {
      session.bot.deleteMessage(session.channelId, messageId).catch(() => {})
    }, 15000)
    return
  }
  if (BotUp == 0) {
    await session.send('德瑞Bot目前不在线~\n\nQ：为什么会不在线？\nA: 因为德瑞Bot是需要人工手动挂的，如果你有疑问可以和群主一起挂，增加Bot在线时长~');
  }
  if (BotUp == 1) {
    await session.send(('德瑞Bot已在线！Bot ID为：' + String(String(BotPSN) + String('   请配合差传Bot使用！目前在线的差传Bot PSN为：' + String(CCPSN)))));
  }
})
  
  ctx.command('德瑞Bot使用方法').action(async ({session},...args)=>{
    
    const cooldown = isInCooldown(session.userId, '德瑞Bot使用方法', 60);
    if (cooldown) {
      const msg = `操作频繁，请${cooldown}秒后再试。`
      const messageId = await session.send(msg)
      setTimeout(() => {
        session.bot.deleteMessage(session.channelId, messageId).catch(() => {})
      }, 15000)
      return
    }
    if (BotUp == 0) {
      await session.send(('提示：目前德瑞Bot不在线，请等待上线。本群所有的Bot都不用加好友，直接追战局即可！开启任意差事后追加德瑞Bot' + String('的战局，落地后人物消失即为成功，此时再追加差传Bot：' + String(String(CCPSN) + '的战局，接受所有警告，落地后人物出现后跑动一下便成功获取了别惹德瑞终章。更加详细的Bot使用教程请扫码观看视频教程。'))));
      return (h('image', { url: 'https://webp.antwen.com/imgs/dre_bot.png' }));
    }
    if (BotUp == 1) {
      await session.send(('提示：德瑞Bot已在线，所有的Bot都不用加好友，直接追战局即可！开启任意差事后追加本次德瑞Bot的PSN：' + String(String(BotPSN) + String('的战局！落地后人物消失即为成功，此时再追加差传Bot：' + String(String(CCPSN) + '的战局，接受所有警告，落地后人物出现后跑动一下便成功获取了别惹德瑞终章。更加详细的Bot使用教程请扫码观看视频教程。')))));
      return (h('image', { url: 'https://webp.antwen.com/imgs/dre_bot.png' }));
    }
  
  });
  
  ctx.command('如何加Bot好友').action(async ({session},...args)=>{
    if (BotUp == 1) {
      await session.send(('一般情况下本群Bot都无需添加好友直接追战局即可使用。差传Bot不能添加好友，若想添加德瑞Bot好友，请搜索PSN：' + String(BotPSN)));
    }
    if (BotUp == 0) {
      await session.send('德瑞Bot暂时不在线，请耐心等待，稍安勿躁~');
    }
  
  });
  
  ctx.command('SetTp').action(async ({ session }, ...args) => {
    if (AdminList.includes(session.userId)) {
      let cc = args[0];
      CCPSN = cc;
      return ('差传Bot PSN设置成功！目前的差传Bot PSN为：' + String(CCPSN));
    } else {
      await session.send('仅限管理员可使用本功能');
    }
  });
  ctx.command('差传Bot查询').action(async ({session},...args)=>{
    await session.send(('目前可用的差传Bot PSN为：' + String(String(CCPSN) + '   如果Bot不可用请等待更新！')));
  
  });

  ctx.command('AddAdmin <newAdmin>', '添加新的Bot管理员')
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
ctx.command('GTA6倒计时', '查询GTA6距离发售还有多久')
  .action(() => {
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

    return `距离GTA6发售还有：${days}天${hours}小时${minutes}分${seconds}秒`
  })

  ctx.command("test111").action(async ({ session }) => {
    await session.qq.sendMessage(session.channelId, {
      msg_type: 2,
     // msg_id: session.messageId,
      markdown: {
        custom_template_id: "102693473_1755246441",
        params: [
            {
                "key": "title",
                "values": [
                    "第一个文字参数"
                ]
            },
            {
                "key": "subtitle",
                "values": [
                    "第二个文字参数"
                ]
            },
            {
                "key": "content_intro",
                "values": [
                    "11111"
                ]
            },
            {
                "key": "content_list",
                "values": [
                    "2222"
                ]
            },
            {
                "key": "footer",
                "values": [
                    "4444"
                ]
            }
        ],
      },
    });
  });
}
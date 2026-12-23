export const TOUR_KEY = 'fraud.onboarding.v1';

export const TOUR_STEPS = [
  { title: '欢迎来到反诈游戏工坊', icon: 'shield', text: '第一次来？用一小段指引，认识这里的学习、创作和分享功能。你可以随时跳过，以后从页面底部的「新手指引」重新查看。', tip: '先玩一局了解骗局，再把学到的内容分享给更多人。' },
  { target: 'map', title: '段位闯关：从故事里练习防骗', icon: 'game', text: '从青铜开始，逐步解锁白银、黄金和钻石，共 36 个故事。跟随对话查看线索、操作物件、作出选择，完成后获得星级和案卡。', tip: '结尾可以看案件复盘、重练关键选择、保存复盘图，也能打开讲解卡。' },
  { target: 'latest', title: '最新骗局：了解新出现的套路', icon: 'alert', text: '查看带来源和日期的公开预警，了解风险信号与防范建议。可以打开报道原文，也可以进入对应情景练一局。', tip: '想把预警用于课堂或社区宣传？还可以用这个主题继续创作。' },
  { target: 'create', title: '创作工坊：自己做一局反诈游戏', icon: 'spark', text: '输入一句话、选择内置案卡，或粘贴和导入 TXT／Markdown 案例来创作。可以设置参与人群、使用场景、玩法与活动时长。', tip: '生成后可修改标题和情境、试玩、投屏，制作讲解卡和海报，再发布分享。AI 生成需要服务就绪；导入前请移除真实个人信息。' },
  { target: 'library', title: '骗局图鉴：随时查阅反诈知识', icon: 'book', text: '这里有 36 张案卡，覆盖身份冒充、校园青春、交易物流、理财兼职、家庭社区和技术陷阱。可以按关键词、人群和分类查找。', tip: '点开案卡能查看破绽、应对步骤和公开来源，直接试玩或提交内容纠错。' },
  { target: 'works', title: '我的作品：保存和管理你的创作', icon: 'bag', text: '在这里继续编辑、试玩或复制草稿，按名称和发布状态查找作品。发布成功后可复制试玩链接、下载二维码和宣传海报。', tip: '草稿保存在当前浏览器。自定义内容可能需要审核；跨设备扫码需要可访问的网站地址。' },
  { target: 'profile', title: '反诈档案：看看自己的成长', icon: 'badge', text: '查看游玩记录、最佳星级、当前段位、已收集案卡和成就勋章。「易踩坑点」会记录失误、后果和改进建议，方便再次练习。', tip: '学习记录保存在当前浏览器，清理网站数据会清除记录，暂不支持跨设备同步。' },
  { target: 'templates', title: '情景玩法：挑一种喜欢的方式', icon: 'layers', text: '八种玩法包括漫画找破绽、拟真手机、真假对照、危机反应、证据拼图、线索圆桌、隐私打码和安全接线。', tip: '每种玩法都可以先试玩，再带着这个玩法进入创作工坊。' },
  { target: 'guide', title: '讲解卡：把游戏带进公益活动', icon: 'clipboard', text: '讲解卡包含开场问题、案件经过、风险线索、处理建议和课后讨论，适合班会、社区活动和家庭共学。', tip: '支持下载 PDF、打印和复制群文案；具体作品也有自己的讲解卡。' },
  { target: 'admin', title: '内容审核与数据：给活动组织者', icon: 'filecheck', text: '管理人员可以复核自定义作品、核对采集预警、处理纠错，并查看匿名试玩次数、完成率和易错案卡。', tip: '管理入口按部署设置验证权限。普通用户可以直接学习和游玩，无需进入后台。' },
  { title: '准备好了，开始你的第一局', icon: 'play', text: '想学习？从「段位闯关」开始。想做宣传内容？去「创作工坊」。想查资料？打开「骗局图鉴」。', tip: '以后需要帮助，点击页面底部的「新手指引」，就能再次查看完整介绍。' },
];

// Keep the bubble within the viewport, including narrow phones and zoomed layouts.
export function placeTourBubble(rect, width, height, viewportWidth, viewportHeight) {
  const gap = 18, margin = 16;
  const left = Math.max(margin, Math.min(rect ? rect.left + rect.width / 2 - width / 2 : (viewportWidth - width) / 2, viewportWidth - width - margin));
  if (!rect) return { left, top: Math.max(margin, (viewportHeight - height) / 2), side: 'center' };
  const below = rect.bottom + gap;
  const above = rect.top - gap - height;
  const side = below + height <= viewportHeight - margin ? 'below' : above >= margin ? 'above' : 'center';
  const top = side === 'below' ? below : side === 'above' ? above : Math.max(margin, (viewportHeight - height) / 2);
  return { left, top, side };
}

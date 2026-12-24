export const TOUR_KEY = 'fraud.onboarding.v1';

export const TOUR_STEPS = [
  {
    title: '反诈游戏工坊', art: 'hero', focus: '62% 58%',
    text: '想玩一局，去「段位闯关」。想把听说的骗局做成游戏，去「创作工坊」。',
  },
  {
    target: 'map', title: '段位闯关', art: 'templates/quiz', focus: '96% 50%',
    text: '每过一关，就能拿到一张案卡。集齐青铜的 9 张案卡，就能升到白银。',
  },
  {
    target: 'latest', title: '最新骗局', art: 'templates/call', focus: '74% 50%',
    text: '打开一条预警，点「体验微情景」。玩完再读原文，看看你和当事人做了哪些不同的选择。',
  },
  {
    target: 'create', title: '创作工坊', art: 'templates/branch', focus: '7% 50%',
    text: '用一句话就能创作游戏，还能选择案卡、玩法、使用场景和参与人群。',
  },
  {
    target: 'library', title: '骗局图鉴', art: 'templates/clues', focus: '4% 50%',
    text: '这里收录了 36 种经典骗局，涵盖不同类型和难度。',
  },
  {
    target: 'works', title: '我的作品', art: 'templates/evidence', focus: '94% 50%',
    text: '草稿保存在这个浏览器里。发布游戏后，你可以把链接或二维码发给朋友。',
  },
  {
    target: 'profile', title: '反诈档案', art: 'templates/transfer', focus: '92% 50%',
    text: '在「易踩坑点」里看看上次错在哪儿。点「重新挑战」，你就能再选一次。',
  },
  {
    target: 'templates', title: '情景玩法', art: 'templates/ai', focus: '93% 50%',
    text: '八种玩法都能试玩。碰到喜欢的，点「用此玩法」就能直接去创作。',
  },
  {
    target: 'guide', title: '讲解卡', art: 'templates/roles', focus: '5% 50%',
    text: '开班会时，先让大家各自选一次。再把讲解卡投到大屏上，一起找出最可疑的那句话。',
  },
  {
    target: 'admin', title: '内容审核与数据', art: 'templates/chat', focus: '94% 50%',
    text: '活动负责人在这里审核作品。想知道有多少人玩到了最后，打开「试玩数据」就能看到。',
  },
  {
    title: '下次接着玩', art: 'templates/blind', focus: '95% 50%',
    text: '下次来，点首页的「继续闯关」。想重看这份指引，点页脚的「新手指引」。',
  },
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

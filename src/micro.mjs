import { validateDrama } from './drama.mjs';
import { dialogue } from './dialogue.mjs';
import { CASE_BY_ID, CATEGORY_BY_ID, SOURCES, TEMPLATE_BY_ID } from './data.mjs';

export const FORMATS = [
  { id:'clues', name:'漫画找破绽', icon:'search', color:'lime', action:'观察画面，放大物件，标记两处破绽', detail:'翻看画面里的物件，分清哪些细节只是装饰，哪些才暴露了骗局。', demo:'health' },
  { id:'chat', name:'拟真手机', icon:'smartphone', color:'sky', action:'查资料、结束会话，再封存记录', detail:'在模拟手机上查看陌生人的资料，试着追问，看看对方会怎么催你。', demo:'refund' },
  { id:'evidence', cover:'ai', name:'真假对照', icon:'scan', color:'lilac', action:'对照两份材料，在来件中圈出全部差异', detail:'标题可以照抄，办理渠道和要求却变了。把两份材料逐行对照。', demo:'class-fee' },
  { id:'transfer', name:'危机反应', icon:'timer', color:'peach', action:'连续判断六项请求，决定拦截或放行', detail:'共享屏幕、转账或授权即将生效。辨别日常请求和异常授权。', demo:'share-screen' },
  { id:'puzzle', cover:'evidence', name:'证据拼图', icon:'layers', color:'yellow', action:'交换碎片，拼出对方的要求', detail:'被打乱的截图藏着关键要求。沿画面拼合碎片，读出对方真正想让你做的事。', demo:'job' },
  { id:'roles', name:'线索圆桌', icon:'users', color:'rose', action:'把三方发言连到对应的记录', detail:'谁在联系你，事情是否属实，正常流程怎么走？用三根线把发言和独立记录连起来。', demo:'boss' },
  { id:'privacy', cover:'branch', name:'隐私打码', icon:'shield', color:'sky', action:'划过隐私打码，留下求证线索', detail:'发给别人求证前，给截图副本打码。别让自己的身份、账号和验证码一起外泄。', demo:'password' },
  { id:'wire', cover:'call', name:'安全接线', icon:'phone', color:'lime', action:'转动线路，连接原有渠道', detail:'从自己的设备出发，绕开对方发来的入口，接通原本就认识的联系人或服务。', demo:'ai-voice' },
];
// Historical shares use the original identifiers. New activities only exist in the scene player.
export const findTemplate = id => FORMATS.find(item => item.id === id)
  ?? (Object.hasOwn(TEMPLATE_BY_ID,id) ? TEMPLATE_BY_ID[id] : undefined);
export const TIERS = [
  { name: '青铜', label: '初入现场', tip: '走进不同的生活场景', color: '#ffcc9c',
    ids: ['game-skin','quiz-prize','job','game-recharge','qr-gift','fake-shop','health','tour','idol'] },
  { name: '白银', label: '真假难辨', tip: '把收到的消息和原记录对照', color: '#dce8fa',
    ids: ['package','refund','class-fee','scholarship','remote-app','etc','pension','airline','credit'] },
  { name: '黄金', label: '情感施压', tip: '在催促和人情压力下保持冷静', color: '#ffe17c',
    ids: ['friend','boss','family-emergency','campus-loan','cashback','game-trade','romance','elder-invest','loan'] },
  { name: '钻石', label: '前沿黑科技', tip: '应对音视频冒充与设备风险', color: '#b7f1ec',
    ids: ['phishing','membership','invest','crypto','password','ai-voice','ai-face','police','share-screen'] },
];
export const ORDER = TIERS.flatMap(tier => tier.ids);
export const tierIndex = id => TIERS.findIndex(tier => tier.ids.includes(id));
export const formatFor = id => FORMATS.find(item => item.id === id) ?? FORMATS[1];

// Each case ties the illustrated objects to a concrete request and an independent source.
const props = {
  'game-skin': ['皮肤派送员','限定外观待领取','提交账号口令','游戏活动中心','游戏内领取','没有这次赠送活动','退出领取',72,30,56,75],
  'quiz-prize': ['抽奖助手','幸运大奖通知','先付领奖费','活动主办方','领奖免费','名单里没有这次中奖记录','取消支付',37,58,78,70],
  job: ['招聘专员','录用通知书','收取入职押金','企业招聘页','不收押金','企业未发布这份录用通知','暂停缴费',69,40,55,81],
  'game-recharge': ['折扣代充','限时充值特惠','私下交保证金','游戏商城','游戏内结算','商城没有该优惠','停止付款',70,26,48,74],
  'qr-gift': ['赠品摊主','扫码领玩偶','读取通讯录','主办方公告','现场登记即可','活动无需开放通讯录','关闭授权',29,49,79,36],
  'fake-shop': ['二手卖家','超低价现货','私下转账','原购物平台','平台内支付','平台找不到对应交易','取消转账',79,26,65,83],
  health: ['讲座助理','特效产品海报','今天就要付定金','正规医疗机构','先咨询医生','宣传中的疗效无法确认','停止付款',44,22,72,46],
  tour: ['旅行顾问','免费旅游券','另外交高额押金','旅行社公示','费用写入合同','这张券没有对应行程','暂停缴费',29,39,74,65],
  idol: ['粉丝联络员','见面会邀请','转入个人账户','官方票务','票务平台购票','没有这场内部售票活动','暂停转账',49,76,78,31],
  package: ['快递理赔员','包裹遗失通知','私聊办理赔付','物流订单','包裹运输中','包裹仍在正常运输','退出理赔',37,70,65,48],
  refund: ['售后专员','订单退款通知','要求共享屏幕','订单客服','订单内处理','订单没有发起退款','断开共享',26,46,73,60],
  'class-fee': ['群内新老师','缴费通知','个人收款码','学校缴费系统','学校统一收费','学校没有下发缴费通知','暂停付款',84,23,61,62],
  scholarship: ['助学金专员','补助领取通知','先交认证费','学校资助中心','免费申请','学校没有临时补助通知','停止缴费',68,49,83,81],
  'remote-app': ['技术支持','服务工具','索要设备控制权','应用商店','无需远程控制','商店中查不到该工具','拒绝控制',49,75,77,29],
  etc: ['服务通知','ETC 到期提醒','短信内重新认证','原办理机构','原渠道办理','当前通行服务正常','退出认证',43,49,68,75],
  pension: ['补发专员','养老金补发','先转账再领取','社保服务','无需转账','没有这项补发业务','取消转账',51,73,75,37],
  airline: ['改签客服','航班取消提醒','私人通道改签','原购票平台','原订单处理','航班状态正常','暂停支付',54,57,74,27],
  credit: ['信用顾问','信用修复服务','付费消除记录','征信服务','按规定申请异议','没有付费消除记录的服务','取消付款',48,60,75,43],
  friend: ['老同学','同学紧急借款','转给第三人','同学原号码','先与本人确认','同学表示没有借钱','暂停转账',56,68,78,43],
  boss: ['新来的主管账号','加急付款单','绕开内部审批','主管原号码','先走审批','主管没有发出付款指令','撤回付款',78,36,65,81],
  'family-emergency': ['陌生来电','家人紧急求助','要求保密转账','家人原号码','先联系家人','家人已确认平安','挂断来电',62,41,78,74],
  'campus-loan': ['课程顾问','培训报名表','附带借款授权','学校咨询处','费用明示','合同附有额外借款条款','暂停签约',42,75,72,26],
  cashback: ['任务群助理','任务报酬','先垫钱再提现','正规招聘平台','工作无需垫资','平台没有这项任务','停止垫付',79,29,56,65],
  'game-trade': ['交易担保员','账号交易单','提现另收费用','游戏客服','以交易规则为准','该担保服务没有获得授权','停止缴费',68,32,25,77],
  romance: ['熟悉的网友','共同投资邀请','转入指定账户','金融机构公示','先核实资质','无法确认这家机构的资质','取消转账',28,31,63,73],
  'elder-invest': ['养老顾问','养老项目合同','保本高息承诺','民政公开信息','核实机构资质','项目承诺无法得到证实','暂停签约',46,80,76,34],
  loan: ['贷款经理','审批通过单','收取解冻费','银行服务','按正式合同办理','银行没有这笔待解冻贷款','暂停缴费',45,81,76,27],
  phishing: ['账号安全组','重新登录提醒','索取额外信息','官方服务入口','使用原登录入口','官方页面没有异常提示','关闭页面',41,66,81,43],
  membership: ['续费专员','自动扣款提醒','共享屏幕取消','订阅管理','平台内取消','没有对应的付费订阅','断开共享',58,56,80,24],
  invest: ['理财顾问','独家收益截图','承诺保本高息','监管公开信息','风险充分披露','查不到产品的有效资质','停止转账',61,24,80,81],
  crypto: ['投资群友','资产增长图','要求私下入金','金融机构咨询','先核实平台','截图中的资产无法证实','暂停转账',45,35,76,72],
  password: ['账号客服','身份确认请求','索取短信验证码','账号安全中心','验证码仅本人使用','刚才的短信是授权提醒','停止发送',46,60,69,31],
  'ai-voice': ['同事的语音','语音垫款请求','拒绝回拨','同事原号码','先联系本人','同事没有提出垫付请求','暂停付款',56,68,77,29],
  'ai-face': ['亲友视频','视频求助','转给陌生人','亲友原号码','先联系本人','亲友本人没有发起求助','挂断视频',35,72,74,38],
  police: ['陌生办案来电','涉案通知','要求转入安全账户','公开警务渠道','核对机构身份','该转账要求并非正规办案流程','挂断来电',32,69,77,30],
  'share-screen': ['远程客服','账户检查','共享全部屏幕','平台安全中心','无需共享屏幕','没有需要共享屏幕的服务','断开共享',50,29,35,76],
};

export function inferFormat(text) {
  return [
    ['puzzle',/拼图|拼回截图|拼合碎片|还原截图/], ['roles',/圆桌|三方线索|证词连线|交叉求证/],
    ['privacy',/打码|脱敏|隐私涂黑/], ['wire',/接线|旋转线路|线路拼接/],
    ['clues',/找茬|找破绽|找线索/], ['chat',/手机模拟|来电模拟|聊天模拟/],
    ['evidence',/真假对照|找不同|鉴伪/], ['transfer',/反应挑战|倒计时|危机反应/],
  ].find(([,pattern])=>pattern.test(text))?.[0];
}
export function defaultFormat(id) {
  if (['job','fake-shop','airline','game-trade','crypto'].includes(id)) return 'puzzle';
  if (['tour','pension','boss','elder-invest','invest'].includes(id)) return 'roles';
  if (['qr-gift','scholarship','credit','password'].includes(id)) return 'privacy';
  if (['package','friend','family-emergency','ai-voice'].includes(id)) return 'wire';
  if (['ai-face','share-screen','membership','police'].includes(id)) return 'transfer';
  if (['class-fee','remote-app','etc','phishing','campus-loan'].includes(id)) return 'evidence';
  if (['game-skin','quiz-prize','health','idol'].includes(id)) return 'clues';
  return 'chat';
}
export function normalFormat(id) {
  if (FORMATS.some(item => item.id === id)) return id;
  return ({ quiz: 'transfer', ai: 'transfer', blind: 'clues', call: 'chat' })[id] ?? 'chat';
}
export function scenarioFor(id) {
  const [sender, object, request, channel, baseline, result, stop, x1, y1, x2, y2] = props[id];
  return { sender, object, request, channel, baseline, result, stop, spots: [[x1,y1],[x2,y2]] };
}

export function validateStory(input, cleanText) {
  if (!input || typeof input !== 'object') return undefined;
  const story = {};
  if(input.drama!==undefined)story.drama=validateDrama(input.drama,cleanText);
  for (const [key, max] of Object.entries({ intro: 74, sender: 12, line: 36, caption: 20, comparison: 15, warning: 20, mistake: 44, venue: 12, followUp: 30, clue1: 25, clue2: 25 })) {
    const value = cleanText(input[key], max);
    if (value) story[key] = value;
  }
  if (!story.intro || !story.mistake) throw new Error('情景缺少事件背景或风险说明。');
  if (typeof input.artId === 'string' && /^[a-f0-9]{20}$/.test(input.artId)) story.artId = input.artId;
  return story;
}
// The first activity follows the creator's choice. Later actions follow the risk.
function actionsFor(id,format) {
  if (format==='puzzle') return [format, tierIndex(id)>0?'evidence':'chat','verify'];
  if (format==='roles') return [format,'verify','privacy'];
  if (format==='privacy') return [format,'verify','archive'];
  if (format==='wire') return [format,'verify',tierIndex(id)>1?'privacy':'archive'];
  if (format==='clues' && ['quiz-prize','tour','job','health','fake-shop'].includes(id)) return [format,'chat','verify'];
  if (format==='clues' && tierIndex(id)>=2) return [format,'evidence','verify'];
  if (format==='evidence' && !['scholarship','pension','airline'].includes(id)) return [format,'transfer','verify'];
  if (format==='chat')return [format,'verify',tierIndex(id)>=2?'transfer':'privacy'];
  if (format==='transfer' && ['membership','phishing','police','remote-app','password'].includes(id)) return [format,'evidence','verify'];
  return [format,'verify','archive'];
}
export function microGame(config) {
  const card = CASE_BY_ID[config.caseId];
  const template = formatFor(normalFormat(config.templateId));
  const base = scenarioFor(card.id);
  const speech = dialogue(card.id);
  const story = config.story ?? {};
  const prop = { ...base, sender:story.sender || base.sender, object:story.caption || base.object,
    request:story.comparison || base.request, result:story.comparison ? '原渠道未确认这项要求' : base.result };
  const actions=actionsFor(card.id,template.id);
  const labels={puzzle:'拼回原始截图',roles:'串起三方线索',privacy:'给截图打码',wire:'接通可信渠道',clues:'圈出两处异常',chat:'查看消息来源',evidence:'核对两份材料',transfer:'拦下危险请求',verify:'从原渠道核实',archive:'留好证据'};
  const nextContext={
    privacy:'你想把经过发到群里提醒大家。只处理截图副本，保留能说明问题的内容。',
    verify:template.id==='wire' ? '线路已接通，等待「'+prop.channel+'」的回复。' : story.intro ? '对方自称「'+(story.sender || prop.sender)+'」。从你信任的渠道确认这件事。' : card.exhibit, archive:prop.result+'。留下记录，方便之后说明经过。',
    chat:'「'+(story.sender || prop.sender)+'」发来了私信。看看对方接下来怎么说。',
    transfer:'手机弹出一项待处理的请求。先看清对方想让你做什么。',
    evidence:'现在把收到的材料和原渠道记录放在一起，看看哪里对不上。',
  };
  const direction={
    verify:'通过独立渠道确认消息是否属实', archive:actions.includes('chat')?'处理截图中的私密信息':'整理原始记录并封存',
    ...Object.fromEntries(FORMATS.map(f=>[f.id,f.action])),
  };
  const success={
    puzzle:'截图已复原，关键要求现身',roles:'三份记录对上了',privacy:'副本已脱敏，原件仍保留',wire:'已接通「'+prop.channel+'」',
    clues:'找到两处破绽',chat:'已中止可疑联系',transfer:'已拦下危险操作',
    evidence:'差异都找到了',verify:prop.result,archive:'证据已保存',
  };
  const explanations={
    puzzle:'对方借「'+prop.object+'」提出「'+prop.request+'」。先别照做，核对原渠道的办理要求。',
    roles:'「'+prop.sender+'」提出「'+prop.request+'」，但原渠道显示「'+prop.baseline+'」。再独立确认一次。',
    privacy:'求证只需要说明经过和可疑要求。私密资料已经遮住，原始证据请单独保存。',
    wire:'你绕开了「'+prop.sender+'」附的入口。接下来从原来的联系方式查证。',
    verify:card.steps[1]+'。',archive:card.steps[2]+'。',
    chat:'对方提出「'+prop.request+'」，别急着照做。'+card.steps[0]+'。',
    clues:(story.clue1 || card.flags[0])+'，还有「'+(story.clue2 || card.flags[1])+'」。',
    transfer:(story.mistake || speech.consequence)+' 这次你及时停了下来。',
    evidence:'原渠道是「'+prop.channel+'」，办理要求为「'+prop.baseline+'」。',
  };
  const rounds=actions.map((action,index)=>{
    const intro=story.intro || card.hook;
    const context=index===0 ? (action==='privacy' ? intro+' 你准备发截图向群友求证。' : intro) : nextContext[action];
    const alternate=index===0 ? card.exhibit : action==='verify' ? '从你熟悉的渠道确认这件事，留心对方的催促。' :
      action==='archive' ? '事情有了结果，哪些记录能帮你说明经过？' : card.exhibit;
    return {id:'step-'+index,action,question:labels[action],instruction:direction[action],success:success[action],
      context:config.edits[index] || ((config.variants[index] ?? 0)%2 ? alternate : context),
      explanation:explanations[action],takeaway:card.steps[index]};
  });
  if(story.drama) {
    for(const [i,r] of story.drama.script.rounds.entries()){
      const node=story.drama.direction.nodes[i];
      Object.assign(rounds[i],{context:config.edits[i]||r.setup,question:node.label,
        instruction:node.action,explanation:r.consequence,success:node.back,takeaway:story.drama.script.lesson});
    }
  }
  const [a,b] = prop.spots;
  const neutral = [[16,22],[83,78],[19,74],[83,22],[47,20],[50,78]]
    .filter(([x,y]) => [a,b].every(([u,v]) => Math.hypot(x-u,y-v)>27)).slice(0,2);
  const marks = [
    { id:'offer', pos:a, name:story.caption || prop.object, detail:story.clue1 || card.flags[0], risk:true },
    { id:'request', pos:b, name:prop.request, detail:story.clue2 || card.flags[1], risk:true },
    { id:'time', pos:neutral[0], name:'收到时间', detail:'今天 15:42。前一次联系在 14:30。', risk:false },
    { id:'picture', pos:neutral[1], name:'人物配图', detail:'彩色头像，边缘有一圈金色描边。', risk:false },
  ];
  const warnings={
    'ai-voice':'垫款即将发出，对方拒绝接听回拨', 'ai-face':'视频通话中，对方要求转给陌生人',
    'share-screen':'对方请求查看整个手机屏幕',membership:'取消续费时弹出了共享屏幕请求',
    police:'来电要求转入所谓安全账户',password:'验证码即将发给陌生联系人',
    'qr-gift':'领取赠品时弹出通讯录访问请求',boss:'未审批的付款即将发出',
    friend:'收款人与借钱的朋友姓名不符',credit:'一笔征信修复费用等待支付',
    'remote-app':'应用正在申请远程控制设备', 'campus-loan':'报名合同附带了借款授权',
    'family-emergency':'陌生来电要求保密汇款',romance:'投资款即将转给网友提供的账户',
  };
  const actionRisk = {
    chat: '你点开了「' + prop.object + '」。',
    clues: '你把普通细节标记成了风险证据。',
    evidence: '你圈出了两份材料中一致的内容。',
    transfer: '倒计时结束前，你没有点「' + prop.stop + '」。',
  };
  const corrections={
    puzzle:{action:'截图还没复原就认定了办理要求。',consequence:'截掉部分内容可能改变原意。',fix:'把截图拼完整，查看对方实际提出的要求。'},
    roles:{action:'你把两种不同用途的线索连到了一起。',consequence:'发件人自称的身份和真实记录可能并不一致。',fix:'分别查身份来源、事情是否属实和正常办理要求。'},
    privacy:{action:'截图副本还留有私密信息。',consequence:'群里的人可能保存、转发你的资料。',fix:'遮住私密信息，再检查一次副本。'},
    wire:{action:'你接通了对方提供的入口。',consequence:'接听的人可能与发信人是同一伙人。',fix:'把线路接到「'+prop.channel+'」。'},
    verify:{action:'你用「'+(story.sender || prop.sender)+'」发来的入口核实。',consequence:'接听者可能仍是发来消息的人，无法证明对方的身份。',fix:card.steps[1]},
    archive:{action:'你把「'+prop.object+'」丢进了废纸篓。',consequence:'缺少原始记录，向平台反映或寻求帮助时难以说明经过。',fix:'保留原始消息或凭证，放进证据夹。'},
  };
  const errors=actions.map(action=>corrections[action] || {
    action:actionRisk[action],consequence:story.mistake || speech.consequence,fix:card.steps[0],
  });
  const scene = { ...prop, sender:story.sender || prop.sender, line:story.line || speech.line, followUp:story.followUp || speech.followUp,
    warning:story.warning || warnings[card.id] || prop.request, compare:story.comparison || prop.request, marks, errors,
    seconds: [20,17,15,12][tierIndex(card.id)], artId:story.artId };
  return { config, case:card, template, rounds, scene, source:SOURCES[card.source], category:CATEGORY_BY_ID[card.category].label,
    name:config.title || story.drama?.script.title || card.name + ' · ' + template.name,
    requiresReview:Boolean(config.title || Object.keys(config.edits).length || config.story) };
}

export function inspectGame(game) {
  const { scene, template, rounds } = game;
  if (!scene || !FORMATS.includes(template) || rounds.length !== 3 || !scene.channel || !scene.stop ||
      rounds.some(step=>!step.instruction || !step.context || !step.success) || !rounds.some(step=>step.action==='verify') ||
      !scene.result || !scene.line || !scene.followUp || scene.sender === scene.channel || scene.baseline === scene.compare || scene.seconds < 5 ||
      scene.marks.filter(item => item.risk).length !== 2 ||
      scene.marks.some(item => !item.pos || item.pos.some(n => n < 5 || n > 95)) ||
      scene.errors.some(item => !item.action || !item.consequence || !item.fix)) {
    throw new Error('情景内容不完整，请重新生成。');
  }
  return game;
}
export const newProfile = () => ({ best:{}, history:[], errors:[], badges:[], streak:0, lastCategory:'', lastCase:'' });

// Preserve old saves, including unfinished corrections and local drafts.
export function restoreProfile(saved) {
  const {points:legacyTotal, ...data}=saved??{};
  const history=Array.isArray(data.history)
    ? data.history.map(({points:legacyRun, ...run})=>run) : [];
  return {...newProfile(),...data,history};
}
export const unlockedTier = profile => {
  let level = 0;
  while (level < TIERS.length - 1 && TIERS[level].ids.every(id => profile.best[id])) level++;
  return level;
};
export function reward(saved, game, mistakes, runId, when = Date.now()) {
  const profile=restoreProfile(saved);
  const { id, category } = game.case;
  // Three concessions is the only path on which a screenplay incurs a loss.
  const authored=game.book?.script||game.book?.endings||(id==='police'&&game.episode&&!game.book);
  const lost=!!authored&&new Set(mistakes.map(item=>item.step)).size===3;
  const stars = lost?0:Math.max(1, 3 - new Set(mistakes.map(item => item.step)).size);
  const previous = profile.history.find(run => run.id === runId);
  const first = !profile.best[id];
  const best = lost?profile.best:{ ...profile.best, [id]:Math.max(stars, profile.best[id] ?? 0) };
  const streak = !previous && !mistakes.length
    ? (profile.lastCategory === category ? profile.streak + Number(id !== profile.lastCase) : 1)
    : previous ? profile.streak : 0;
  const medals = new Set(profile.badges);
  if (Object.keys(best).length && (!authored || !mistakes.length)) medals.add('初次识破');
  if (game.episode && stars===3) medals.add(game.episode.badge);
  if (game.keepsake) medals.add(game.episode?.art==='den'?'星港队徽':'招财猫纪念章');
  if (stars === 3 && !game.episode && !game.book?.script && game.template.id === 'clues') medals.add('火眼金睛');
  if (stars === 3 && !game.episode && !game.book?.script && game.template.id === 'evidence') medals.add('鉴伪高手');
  if (stars === 3 && !game.episode && !game.book?.script && game.template.id === 'transfer') medals.add('危机拦截手');
  if (stars === 3 && !game.episode && !game.book?.script && game.template.id === 'chat') medals.add('拒点链接大师');
  const skills={puzzle:'碎片复原师',roles:'圆桌侦探',privacy:'隐私守护者',wire:'安全接线员'};
  if (!game.episode && !game.book?.script && stars===3 && skills[game.template.id]) medals.add(skills[game.template.id]);
  if (streak >= 2) medals.add(CATEGORY_BY_ID[category].label + '达人');
  if (Object.keys(best).length === ORDER.length) medals.add('全图鉴守护者');
  const run = { id:runId, episode:!!game.episode, edition:game.edition, caseId:id, name:game.name, alert:game.alert, remoteId:game.remoteId, config:game.config, format:game.template.id, stars, when };
  const history = [run, ...profile.history.filter(entry => entry.id !== runId)].slice(0,50);
  const pending = profile.errors.filter(item => item.caseId !== id || item.format !== game.template.id);
  const errors = [...mistakes.map(({ step, action, consequence, fix, image }) =>
    ({ caseId:id, format:game.template.id, remoteId:game.remoteId, runId, step, action, consequence, fix, image, when })), ...pending].slice(0,25);
  const promotion = unlockedTier({best})>unlockedTier(profile) ? TIERS[unlockedTier({best})].name : '';
  return { promotion, profile:{ ...profile, best, history, errors, badges:[...medals],
      lastCategory:previous ? profile.lastCategory : category, lastCase:previous ? profile.lastCase : id, streak },
    stars, first, medals:[...medals].filter(value => !profile.badges.includes(value)) };
}

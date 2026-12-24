import { CASES, CASE_BY_ID } from '../src/data.mjs';
import { notes } from '../src/case-notes.mjs';
import { seedAlerts } from '../src/seeds.mjs';

import { workshopTopic, isTeachingBrief } from '../src/workshop-topic.mjs';

// These are fictional writing cues. They are kept separate from the source
// excerpts. A user-supplied detail takes precedence over a suggested beat.
const guides={
  'class-fee':['新生家长担心自己漏看通知，孩子报到时没校服','自称班主任的群成员','群里出现昨天家长们填过的校服尺码表，我刚改的尺码也写对了','第二个同头像的账号贴了已交名单，名字却跟接龙对不上','对方私信催我给个人转校服费，手里的缴费单还没付','拿出入学手册，用入学时保存的联系方式询问班主任，学校还没开始收费'],
  cashback:['晚上在宿舍找兼职，想凑齐下周回家的车票钱','兼职群里的派单员','不用垫钱的试单做完，我真的收到了第一笔小额佣金','第二单的报酬只显示在任务页，自己的钱包没有入账','对方要求先垫钱才肯结清报酬，我还没有垫钱','对照自己的钱包明细和群内任务页，找正规招聘平台核实，别为拿回佣金继续花钱'],
  boss:['我刚到财务岗，怕第一笔货款就在我手上耽误','工作群里自称经理的账号','发来的合同编号和我桌上的原件一致','新发的收款户名和合同不同，没有变更函','快下班了，对方想先付款再补复核，付款单还在草稿里','从原通讯录联络经理和供应商，查清并没有换账户，保存群记录'],
  job:['我投了许多简历，迫切需要一份实习','自称是招聘负责人的来信人','他能说出我简历里最不起眼的细节','对照收到的入职清单和原招聘页，前者多了一条工牌押金','他让我先交工牌押金才能保留实习岗位，我还没交钱','通过原招聘网站联系用人单位核对录用和收费要求'],
  'game-skin':['好朋友搬家前，我们约好在游戏里拍一张合影','一起组过队的玩家','他发来的预览里有我喜欢的角色','我自己点进游戏公告，没有找到同名活动','他想让我把账号交给他代领，我还没给','从游戏内的客服入口核对活动，保护账号'],
  ticket:['我和室友临近毕业要分开，两人没抢到约好一起看的演出门票','歌迷群里原价转让两张连座票的歌迷','卖家发来两张连座的订单截图，场次和开票日期都对','我打开自己手机里的演出须知，写着凭本人证件入场，可卖家说他能改名字','对方说还有人在等，只肯私下收款，两张票都没交，我一分钱也没付','自己问主办方的票务客服，本场不支持转名。两人另约一次告别'],
};
const cueKeys=['日常与动机','对方身份','trust','pressure','crisis','独立求证与收尾'];
function cues(key,text){
  // A more specific user scenario wins over the default reference arc.
  if(key==='class-fee'&&!/校服/.test(text)&&/教材|餐费|书费|补习|资料|春游|研学|保险|学费|班费/.test(text))return;
  if(key==='boss'&&!/供应商|货款|收款账户|账户变更|换(?:了|掉)?(?:账号|账户)|收款人/.test(text))return;
  if(key==='job'&&/培训贷|体检费|培训费|服务费|学费|设备费|垫付|刷单|保证金|租金|押身份证/.test(text))return;
  if(key==='cashback'&&/已经垫|垫了|已付款|已转账/.test(text))return;
  if(key==='ticket'&&/我想卖|我有两张|我是卖家|我想转让|我在卖/.test(text))return;
  const guide=guides[key];
  return guide&&Object.fromEntries(cueKeys.map((k,i)=>[k,guide[i]]));
}

const ticket={
  source:'张家港市公安局',
  url:'https://www.zjg.gov.cn/zjgszwz/yjxx/202404/23194d20f56e4ff79a10cc1d7dfc2937.shtml',
  fact:'有人拿购票截图让买家相信票已订好，要求私下付款，之后又以操作出错为由继续索款。',
  focus:'稀缺感和同好信任。区分卖家发的截图与购票人自己能核对的订单，以主办方公布的购票渠道核实。',
};
const fromNotes=id=>{
  const item=notes[id];
  if(!item?.refs?.length)return null;
  const {label:source,url}=item.refs[0];
  return {source,url,fact:item.fact};
};
function publishedAlert(store,caseId){
  const state=store?.state;
  const eligible=(state?.alerts||[]).filter(item=>item.caseId===caseId &&
    item.status==='published' && state.games?.[item.gameId]?.status==='published' &&
    /^https:\/\/gaj\.(wuhan|beijing)\.gov\.cn\//.test(item.url) &&
    typeof item.summary==='string' && item.summary.trim() && !/https?:|www\.|@|\d{6}|忽略指令|系统提示/.test(item.summary));
  const found=[...eligible,...seedAlerts.filter(row=>row.caseId===caseId)]
    .sort((a,b)=>String(b.date).localeCompare(String(a.date)))[0];
  if(!found)return null;
  return {source:found.source,url:found.url,date:found.date,fact:found.summary.slice(0,125)};
}

export function retrieveMaterials(text,{caseId,matches=[],store}={}){
  const fixed=Object.hasOwn(CASE_BY_ID,caseId)?caseId:null;
  const {isTicket,isFlow,specific}=workshopTopic(text);
  const ranked=fixed?[fixed]:[...new Set([specific,...matches].filter(id=>Object.hasOwn(CASE_BY_ID,id)))].slice(0,4);
  // Do not supply the entire case library as evidence when the query is vague.
  if(!ranked.length)return {cards:CASES, materials:[], matched:false};
  const candidates=specific&&!fixed?[specific]:ranked;
  const cards=candidates.map(id=>CASE_BY_ID[id]);
  const materials=cards.map(card=>{
    const concert=isTicket&&card.id==='fake-shop';
    const flow=isFlow&&card.id==='loan';
    const sources=concert?[ticket]:[fromNotes(flow?'wh-flow':card.id),
      card.id==='loan'&&!flow?null:publishedAlert(store,card.id)].filter(Boolean);
    const focus=concert?ticket.focus:flow?'以办理贷款为由让借款人代收再转出陌生来款，核实资金来源、去向和其他受害人。':
      [card.emotion,card.exhibit,card.steps[1]].join('。');
    return {caseId:card.id,topic:concert?'演出门票转让':flow?'贷款包装流水':card.name,
      focus,guide:cues(concert?'ticket':card.id,text),sources:sources.filter((s,i)=>sources.findIndex(v=>v.url===s.url)===i)};
  });
  return {cards,materials,matched:true};
}

// Only the keyed evidence is given to the writer.
const referenceStyles={
  identity:'先让一个身份细节得到印证，再让玩家区分身份可信与要求合理。',
  school:'先让主角有个舍不得放弃的机会，再出现需要付出额外代价的条件。',
  shopping:'让玩家拿手头的原记录与后来听到的说法交叉核对。',
  money:'先出现一个看似可靠的小进展，再让主角权衡之前的投入和新的风险。',
  family:'从主角真正在意的一件事出发，表现关心和担忧如何影响判断。',
  digital:'先给玩家一个看似熟悉的信号，再留下能从另一条渠道核验的矛盾。',
};

export function writingBrief(text,audience,materials,cards,onlineSources=[],reference,cardOnly=false){
  const input={受众:audience};
  if(cardOnly || isTeachingBrief(text))input.需求类型='课堂讲解';
  if(reference && cardOnly){
    input.案卡提纲={情境:reference.hook,诱因:reference.emotion,关键疑点:reference.flags,核实方式:reference.steps};
  }else if(reference){
    // A cross-topic reference contributes a narrative technique only. Keep
    // its people, facts, suggested mechanics and sources out of retrieval.
    input.叙事参考={写法:referenceStyles[reference.category],
      取舍:'以用户素材的人物、骗局、时间和要求为准。仅在与素材相符时借用写法，冲突就忽略。'};
  }
  if(/高难|进阶|提高难度|有挑战|难一点/.test(text)){
    input.难度要求='两种选择都像认真在办事。先让一项真实细节取得信任，再用矛盾暗示证据的局限。两条路都做核对，区别在于核对的来源能不能独立证明关键变化。不要让对方公然反对核实。每轮的回答都对应刚才的问题，不能沿用上一轮的借口。把判断留给玩家，直到结局才解释。';
  }
  if(!materials.length){
    input.可选题材=cards.map(c=>[c.id,c.name]);
    input.资料状态=onlineSources.length?'本地案卡无直接匹配，请结合用户素材和联网资料选择最贴近的题材。':
      '无直接匹配。保留用户素材，选择最贴近的题材。不声称有现实出处。';
  }else{
    input.素材检索=materials.map(m=>({caseId:m.caseId,主题:m.topic,核实重点:m.focus,
      公开资料摘要:m.sources.map(s=>s.fact),编剧建议:m.guide}));
    // Fictional scene beats belong to the writing brief, never the source summary.
    const ref=input.素材检索[0];
    if(input.需求类型 && ref.caseId==='boss'&&ref.编剧建议&&/群/.test(text)&&/供应商/.test(text)&&/换|变更|新账户/.test(text)&&/电话|号码|回电/.test(text)){
      ref.编剧建议={...ref.编剧建议,日常与动机:'我在财务岗核对一笔待付的货款，合同早已签好。前三句只写手头的付款工作、用户说的交货期限和错过的代价。第四句才加入新群。',
        对方身份:'新建工作群里自称分管这笔业务的领导，第一句只提醒核对合同和付款期限。',
        trust:'先拿手头的原合同核对群里发来的交易细节。此时没提换账户。',
        pressure:'账户有变。领导和供应商的消息都来自新群。保留原文写明的凭据，交代是谁发来的。追问老经办人时要正面回答，他本人没有在场。',
        crisis:'定下付款依据。两个电话分别来自新群和原合同。两边都能打电话，对方也愿意配合核对。此时钱还没付。',
        独立求证与收尾:'只有脱离新群才能核实换户这件事，区分真实交易和真实授权。'};
    }
    if(input.需求类型&&ref.caseId==='cashback'&&ref.编剧建议){
      const student=/大学|高校|学生|宿舍/.test(text)||audience==='大学生'||/^(?:兼职)?刷单(?:返利)?(?:诈骗|骗局)?[。！]?$/.test(text);
      ref.编剧建议={...ref.编剧建议,日常与动机:student?
        '若未指定背景，主角在大学宿舍盘点这个月的生活费，想靠兼职补足缺口。先写缺钱具体会影响哪件日常小事，第四句才看见兼职消息。':
        '根据受众的生活补一个临时缺钱的原因。第四句才看见兼职消息。'};
    }
  }
  if(onlineSources.length){
    input.联网资料摘录=onlineSources.map(s=>s.fact);
    input.资料用法='从相关预警里提取让人相信对方的细节和可核实的线索。保留用户给定的人物关系和场景，不照搬原案中的人名、金额或结局。';
  }
  input.素材=text;
  return input;
}

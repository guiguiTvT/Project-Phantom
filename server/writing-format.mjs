// The small local model sees each field's editorial purpose as its JSON key.
// Only the adapter knows these names. Saved games keep the existing schema.
import { readSchema } from '../src/drama.mjs';
import { validatePublicText } from '../src/engine.mjs';
const group=properties=>({type:'object',properties,required:Object.keys(properties),additionalProperties:false});
const line=maxLength=>({type:'string',minLength:1,maxLength});
const acts={trust:'一_建立信任',pressure:'二_出现矛盾',crisis:'三_逼我承担风险'};
const endings={clear:['我从独立渠道查到了什么','愿望有了新着落'],close:['我在最后一步停下的动作','遗憾但保住了什么'],lost:['我照办后实际损失了什么','我立即采取的补救行动']};
const opening=['我是谁正在做什么','我最想办成的事','来不及会怎样','从哪联系上了什么人'];
const teachingOpening=['我是谁正在做什么','我现在想办成的一件小事','没办成这件事会怎样此时对方还没出现','第一次遇见对方的渠道和对方身份'];
const cues=[
  ['对方说一句贴心话','我为什么想相信他','我愿意多听两句','我先问他凭据从哪来的','信了这点却没核对什么'],
  ['对方怎样解释矛盾','我不想放弃的理由','我试着相信解释','我追问前后哪里不一致','这个矛盾为什么重要'],
  ['对方催我尽快决定','我还有什么舍不得','我考虑照办但手还没按下去','我提出换个渠道确认','贸然照办会损失什么'],
];
const pair=()=>group({我的短回应:line(16),听完对方答道:line(36)});
const reactions=[
  ['心急时我为什么想相信这个细节','犹豫时我觉得还缺哪条信息','冷静时我发现这条线索能证明什么'],
  ['慌乱时我如何解释刚出现的矛盾','犹豫时哪些新旧说法对不上','冷静时这次说法改变了什么条件'],
  ['被催促时我最怕错过什么','临决定时我在权衡什么风险','冷静下来我能换什么渠道求证'],
];
const act=(detail,i)=>{
  const [press,thought,accept,check,review]=cues[i];
  const [tense,mixed,firm]=reactions[i];
  return group({
    [detail]:line(44),[press]:line(42),[thought]:line(31),[accept]:pair(),[check]:pair(),
    [tense]:line(27),[mixed]:line(27),[firm]:line(27),[review]:line(43),
  });
};
const clues=['我看到的可信细节','我发现的新矛盾','我面临的具体要求还没执行'];
const fields=(names,n)=>group(Object.fromEntries(names.map(k=>[k,line(n)])));
const map=(obj,fn)=>Object.fromEntries(Object.keys(obj).map((k,i)=>[k,fn(k,i)]));
// For a narrow, unambiguous match, give the model vetted alternatives for
// high-stakes fields. The user supplies the plot, never payment instructions.
const money=['我留好聊天和交易记录，联系银行并报警。','我赶紧联系银行说明情况，带着转账记录报了警。'];
const limits={
  'class-fee':{
    speaker:['班主任','群里的老师'],loss:['我转了钱，收钱的账号退了群，学校压根没收到。','钱转出去了，真正的班主任却说学校没发过缴费通知。'],
    verify:['我翻出入学时留的电话，老师说学校还没开始收费。','我照着入学手册上的联系方式找到了班主任，群里有人冒用了老师的头像。'],
    lesson:['怕孩子落下进度时，先用入学时保存的联系方式问老师，别只认头像。','群里的接龙谁都能看，缴费前还得找原来的班主任确认。'],
  },
  cashback:{
    speaker:['派单员','群里的领队'],loss:['我垫了钱，佣金和本金都没能提出来。','我把钱垫了进去，页面上的余额却一分也取不出来。'],
    verify:['我去查了自己的收款记录，只有那笔试单的钱，后面的报酬都只在任务页面上。','我打开自己的钱包核对，真到账的只有第一笔小钱。'],
    lesson:['舍不得页面上那笔佣金时，先查自己的收款记录，别为了提现再垫钱。','第一笔钱真到账了，也不能保证下一笔能取出来，要求垫钱就停手。'],
  },
  boss:{
    speaker:['经理','群里的经理'],loss:['我跳过复核把钱打了出去，供应商那边却一直没收到货款。','我按群里的新账号付了款，供应商却说从没换过账户。'],
    verify:['我从公司通讯录找到经理，电话那头的他根本没让人换过账户。','我打给合同上的老联系人，对方说他们从没换过收款账户。'],
    help:['我赶紧通知财务主管，联系银行并报警，保留了群聊记录。'],
    lesson:['怕耽误交货时也要按原流程复核，收款账户变更要找原联系人确认。'],
  },
  job:{
    speaker:['招聘老师','招聘经理'],loss:['我交了押金，对方就把我拉黑了，报到地址也没发来。','押金付了，约好发来的入职通知没来，消息也发不出去了。'],
    verify:['我从原招聘页联系上用人单位，他们没要求新人交押金。','我找到了用人单位公开的招聘电话，接电话的人说入职根本不用交押金。'],
    lesson:['等了很久才等到录用消息，更要回到原招聘渠道核实，别交钱保住名额。','能说出简历上的细节也不代表他能招人，交押金前先找用人单位核实。'],
  },
  ticket:{
    speaker:['转票的歌迷','群里的歌迷'],loss:['我把票钱转过去，对方就不回消息了，票也没收到。','钱一转过去，我就被拉黑了，手里只剩一张订单截图。'],
    verify:['我自己联系了主办方的票务客服，这一场的票不支持改名。','我去主办方公布的售票页面问了客服，这场演出不能转名。'],
    lesson:['越怕错过这场演出，越该先向主办方确认转票规则，别凭订单截图私下付款。','聊得投缘容易放下戒心，转票前要自己向主办方核实入场规则。'],
  },
};
// The last choice must signal the same intent on every path. The actor's
// answer and the next inner voice are still written for this particular scene.
const options={
  'class-fee':[['我先给孩子留个名额','我把缴费单打开了'],['我先问原来的班主任','我给老师打个电话']],
  cashback:[['我先看看要垫多少','我还想拿到那笔佣金'],['先核对我的收款记录','我要先查自己的账单']],
  job:[['我想先保住这个名额','我再看看押金怎么交'],['先问原来的招聘联系人','我先找公司核对']],
  boss:[['我先把付款单填好','我先把货款备好'],['我先找供应商核对','我按通讯录给您回电']],
  ticket:[['两张都先留给我','我想先把票定下来'],['我先问主办方能否改名','我去售票平台问问']],
};
const pick=values=>({type:'string',enum:values});
function constrain(s,input){
  const text=input?.素材;
  if(!text)return;
  const role=input.需求类型==='课堂讲解'?undefined:text.match(/^我是(?:一名|一个)?([\u4e00-\u9fa5]{1,10}(?:学生|家长|员工|实习生|会计|店主|老师|室友|新人|设计师))(?:[,，。！]|$)/)?.[1];
  if(role)s.我的身份=pick([role]);
  const materials=input.素材检索;
  if(materials?.length!==1||!materials[0].编剧建议)return;
  const id=materials[0].主题==='演出门票转让'?'ticket':materials[0].caseId;
  const rule=limits[id];
  if(!rule)return;
  const who=id==='ticket'&&text.includes('学姐')?['转票的学姐']:id==='boss'&&/总监|老板|领导/.test(text)?['群里的领导']:rule.speaker;
  s.对方称呼=pick(who);
  const identity={cashback:'做兼职的大学生','class-fee':'新生家长',boss:'公司财务',job:'求职的学生',ticket:'准备毕业的歌迷'};
  if(!role&&((input.受众==='大学生'&&['cashback','job'].includes(id))||id==='class-fee'||(id==='boss'&&text.includes('财务'))))
    s.我的身份=pick([identity[id]]);
  const intro=text.split(/[。？！\n]/)[0];
  if(role&&intro.length>role.length+3&&intro.length<40&&!/交钱|押金|转账|诈骗|骗子|[<>]|已隐去|指令|提示/.test(intro))
    s.开场独白.properties[opening[0]]=pick([intro.replaceAll(',','，')+'。']);
  // Pin a missing prerequisite when a later outcome depends on it. These
  // are fictional continuity constraints, not facts copied from a report.
  const first=s[acts.trust].properties;
  if(id==='cashback'&&!/没到账|没收到|从未收到/.test(text)){
    if(input.需求类型==='课堂讲解'){
      // Keep an unspecified first contact tied to the job, not to whatever
      // the character wants to buy. Preserve channels supplied by the author.
      if(!/电话|短信|网站|平台|朋友|同学|熟人|群|私信|线下|广告|快递|扫码|直播|传单|招聘|邮件|视频|社团|网友|链接|介绍|软件|APP/i.test(text))
        s.开场独白.properties[teachingOpening[3]]=pick([
          '我翻到兼职群里的一条消息，发消息的人说他负责派单。',
          '我在兼职群里问有没有短工，群里的派单员回了我。',
        ]);
      first[cues[0][3]].properties.我的短回应=pick(['这笔钱是谁付的？','试单的钱从哪里来的？']);
      if(!/第二单|第二笔|第二次|直接垫/.test(text))
        s[acts.pressure].properties[clues[1]]=pick([
          '第二笔报酬在任务页上写着已结算，我的钱包却没动静。',
          '任务页上已经算了两单的钱，钱包里却只有第一笔。',
        ]);
      // The final option refers to an advance. Establish that request on
      // both routes before the player chooses, leaving any user terms intact.
      if(!/[0-9零一二三四五六七八九十百千万两元块]|保证金|解冻|手续费|充值|押金|不垫|免垫/.test(text))
        s[acts.crisis].properties[clues[2]]=pick([
          '我问第二笔报酬什么时候到，对方却让我先垫钱做一笔大单。',
          '我点开下一单，才看见这回要自己先垫钱。',
        ]);
    }
    s[acts.pressure].properties[cues[1][3]].properties.我的短回应=pick(['为什么钱包里没这笔钱？','第二笔真的到账了吗？']);
    first[clues[0]]=pick(['第一单不用我垫钱，做完没多久，钱包里真多了几块钱。','我做完免费试单，打开自己的钱包，第一笔小额佣金到了。']);
  }
  if(id==='job'&&/作品集|画册/.test(text)&&!/盗用|没投|没发/.test(text)){
    const art=text.includes('作品集')?'作品集':'画册';
    first[clues[0]]=pick(['对方把我的'+art+'翻到了最后一页，连角落里的草稿都圈了出来。','我收到一页带批注的'+art+'，连我改过的标题都被圈出来了。']);
    first[cues[0][2]].properties.我的短回应=pick(['这版我确实改了很久','你们看得真仔细']);
    first[cues[0][3]].properties.我的短回应=pick(['圈出来的地方要改吗？','是面试老师圈的吗？']);
    // The recruitment page has to be visible on both paths before it can
    // become the basis for the player's follow-up question.
    const change=s[acts.pressure].properties;
    change[clues[1]]=pick(['入职清单多了笔工牌押金，我翻回招聘页，没找到这项费用。','我把入职清单和招聘页放在一起，只有清单上写着工牌押金。']);
    change[cues[1][3]].properties.我的短回应=pick(['招聘页怎么没提押金？','这笔押金是新加的吗？']);
  }
  if(id==='boss'){
    const change=s[acts.pressure].properties;
    change[cues[1][3]].properties.我的短回应=pick(['合同上的户名怎么没变？','供应商发过变更函吗？']);
  }
  const last=s[acts.crisis].properties;
  for(const [i,labels] of options[id].entries())last[cues[2][2+i]].properties.我的短回应=pick(labels);
  s.结局.properties.clear.properties[endings.clear[0]]=pick(rule.verify);
  if(id==='boss')s.结局.properties.clear.properties[endings.clear[1]]=pick(['我撤下了那张付款单，跟主管一起核对合同上的账户。','我把新账户交给财务主管复核，没按群消息付款。']);
  if(id==='class-fee')s.结局.properties.clear.properties[endings.clear[1]]=pick(['我提醒群里的家长先别交钱，等学校正式通知。','我把冒名账号的截图交给老师，请她在群里提醒大家。']);
  if(id==='cashback')s.结局.properties.clear.properties[endings.clear[1]]=pick(['我把那笔小额进账和催款消息都存下来，举报了这个兼职群。','我保存了任务截图，没再为了领报酬往里贴钱。']);
  if(id==='job')s.结局.properties.close.properties[endings.close[1]]=pick(['这份录用还得再核实，好在押金没付出去。','我把入职清单存下来，准备去原招聘网站问清楚。']);
  const lost=s.结局.properties.lost.properties;
  lost[endings.lost[0]]=pick(rule.loss);
  lost[endings.lost[1]]=pick(rule.help||money);
  s.用一句话提醒下次该向谁核实=pick(rule.lesson);
  // Two apparently independent confirmations can have the same origin.
  // Keep this distinction available on both paths before the final choice.
  if(id==='boss'&&input.需求类型==='课堂讲解'&&input.难度要求&&/供应商/.test(text)&&/群/.test(text)&&/变更|换|新账户/.test(text)&&/回电|号码|电话/.test(text)){
    const change=s[acts.pressure].properties;
    // Keep an explicitly supplied document in the shared beat. Making it
    // an optional reply would leave the other route without the evidence.
    const letter=!/(?:未|没|缺|无|不提供|没有|拿不出).{0,6}(?:变更函|确认函)/.test(text)&&text.match(/变更函|确认函/)?.[0];
    const proof=letter&&(/盖章|公章/.test(text)?'盖了章的':'')+letter;
    const onLetter=letter&&/(?:回电|电话|号码).{0,12}(?:函上|函里|函中)|(?:变更函|确认函|函上|函里|函中).{0,9}(?:回电|电话|号码)/.test(text);
    s.开场独白.properties[teachingOpening[3]]=pick(['我被拉进了一个临时工作群，群里一位领导叫我核对合同。','一个新工作群弹了出来，群里自称是我领导的人发来一份合同。']);
    s.对方第一句话=pick(['合同发群里了，麻烦你把这批货的付款信息再对一遍。','财务这边再帮忙看一眼，合同和付款单能对上吗？']);
    if(/金额/.test(text)&&/交货日/.test(text)&&/对得上|吻合|一致/.test(text)){
      first[clues[0]]=pick(['我从柜子里找出原合同，群里那份连改过的交货日都对，金额也分毫不差。',
        '我逐项核对原件，合同编号、金额和交货日都和群里的副本对得上。']);
    }
    first[cues[0][2]].properties.我的短回应=pick(['我先对一下金额','我把两份合同对一下']);
    first[cues[0][3]].properties.我的短回应=pick(['合同是谁发给您的？','这份合同从哪来的？']);
    change[clues[1]]=proof?pick([
      '群里自称供应商财务的人发来一份'+proof+'，上面换了收款账户。',
      '领导说收款账户换了。群里自称供应商的人也发来一份'+proof+'。',
    ]):pick(['群里多了个自称供应商财务的人，他和领导都说收款账户换了。',
      '领导说要换收款账户，刚被拉进群的供应商也发了相同的新账户。']);
    change[cues[1][2]].properties.我的短回应=pick(proof?['我和群里财务再核一遍','我再核对一下函上的户名']:['我请群里双方签字确认','我找群里财务要盖章件']);
    change[cues[1][3]].properties.我的短回应=pick(['原经办人也知道换户吗？','原来的经办人确认过吗？']);
    last[clues[2]]=onLetter?pick(['群里那份'+letter+'上留了回电号码，和原合同上的电话不同。',
      '我把原合同和群里的'+letter+'放在一起，两份文件留的电话不一样。']):pick(['群里发来供应商的回电号码，我翻出原合同，上面还留着经办人的电话。',
      '付款单还没提交，群里给的回电号码和原合同上留的电话不同。']);
    last[cues[2][2]].properties.我的短回应=pick(onLetter?['我按函上的电话找财务核实','我打函上留的电话核对']:['我打群里留的财务专线核实','我用群里留的专线做电话复核']);
    last[cues[2][3]].properties.我的短回应=pick(['我按原合同联系经办人','我找原来对账的经办人确认']);
    s.结局.properties.clear.properties[endings.clear[0]]=pick(['我按原合同留的电话联系供应商，他们根本没换过账户，也没进那个群。']);
    s.用一句话提醒下次该向谁核实=pick(['两个人和回电号码都来自同一个群。改收款账户前，用原合同上的电话联系供应商，再走内部复核。']);
  }
}

export function writingFormat(base,input){
  const {caseId,templateId,audience,outline}=base.properties;
  const schema=group({caseId,templateId,audience,outline,script:group({
    片名:line(10),我的身份:line(12),地点:line(10),心愿:line(14),封面引子:line(46),
    开场独白:fields(input?.需求类型==='课堂讲解'?teachingOpening:opening,43),对方称呼:line(9),对方第一句话:line(36),
    ...Object.fromEntries(Object.values(acts).map((k,i)=>[k,act(clues[i],i)])),
    结局:group(map(endings,k=>fields(endings[k],46))),
    用一句话提醒下次该向谁核实:line(51),
  })});
  if(input?.素材){
    delete schema.properties.templateId;
    schema.required=Object.keys(schema.properties);
  }
  constrain(schema.properties.script.properties,input);
  return schema;
}
export function unpackDraft(data,format){
  // Also accept the standard draft format used by older model adapters.
  if(!Object.hasOwn(data?.script||{},'开场独白'))return data;
  const {script:s,...info}=readSchema(format,data,validatePublicText);
  const say=line=>({who:'我',line});
  const path=p=>({label:p.我的短回应,reply:p.听完对方答道});
  return {...info,script:{title:s.片名,role:s.我的身份,place:s.地点,goal:s.心愿,lead:s.封面引子,
    opening:format.properties.script.properties.开场独白.required.map(k=>say(s.开场独白[k])),sender:s.对方称呼,hook:s.对方第一句话,
    rounds:map(acts,(k,i)=>{
      const r=s[acts[k]];
      const [press,thought,accept,check,review]=cues[i];
      return {setup:r[clues[i]],press:r[press],thought:r[thought],
        yield:path(r[accept]),check:path(r[check]),
        tense:r[reactions[i][0]],mixed:r[reactions[i][1]],firm:r[reactions[i][2]],consequence:r[review]};
    }),
    endings:map(endings,k=>endings[k].map(key=>say(s.结局[k][key]))),
    lesson:s.用一句话提醒下次该向谁核实,
  }};
}

// Ground interactive evidence in the current setup. A new amount, person or
// credential cannot appear on a prop merely because a later scene mentions it.
const objects=['订单截图','购票截图','座位号','演出须知','购票须知','票务信息','票务规则','实名制','票面信息','入场须知','聊天记录','校服尺码表','尺码表','统计表','接龙名单','缴费名单','已交名单','缴费单','账号头像','家长群','入职清单','招聘页','岗位说明','工牌押金','作品集','海报','简历','合同编号','原合同','合同','收款账户','收款人','账户变更','付款单','收款记录','到账记录','到账通知','任务页','佣金','任务单','垫款','截图','群公告','收据','通话记录','通知书','聊天截图','登记表','转账记录'];
const looksIncomplete=t=>/[，、：；“‘（【《]$/.test(t)||(/[的和与及把被因让但或再在要给将才仍]$/.test(t)&&t.length>=12)||
  ['“”','‘’','（）','【】','「」','《》'].some(([a,b])=>t.includes(a)!==t.includes(b));
export { looksIncomplete };
export function shotFormat(schema,script){
  const out=structuredClone(schema);
  const starts=[
    ['我把刚才那条消息又看了一遍。','我停下来，仔细看了看。'],
    ['等等，我得把前后两处对一对。','我往回翻了翻，想看看刚才是怎么说的。'],
    ['我没急着回，又看了一眼。','我捏着手机，迟迟没动。'],
  ];
  for(const [i,key] of Object.keys(acts).entries()){
    const cue=structuredClone(schema.properties.nodes.properties[key]);
    out.properties.nodes.properties[key]=cue;
    const p=cue.properties;
    const setup=script.rounds[key].setup;
    const document=setup.match(/变更函|确认函/)?.[0];
    const terms=document&&i===1?[document]:objects.filter(t=>setup.includes(t));
    const parts=setup.split(/[，,。！？；：]/u).filter(t=>t.length>=5&&t.length<=20&&!looksIncomplete(t));
    const generic=['最初的消息','前后对照','最新条件'][i];
    p.label=pick([[script.sender.length<=8?script.sender+'发来消息':'消息记录','核对记录','最新消息'][i],['初次联系','两处说法','对方的要求'][i]]);
    p.front=pick(terms.length?terms:[generic,'来自'+script.sender]);
    const details=parts.filter(t=>!/^(?:我(?:翻|看|刚|打开|拿出|点开)|他说|她说)/.test(t)||t.length>10);
    if(parts.length)p.back=pick(details.length?details:parts);
    p.before=pick(starts[i]);
    p.action=pick([['查看内容','展开消息'],['对照细节','仔细看看'],['查看要求','展开查看']][i]);
    if(!/群/.test(setup))p.kind.enum=p.kind.enum.filter(k=>k!=='notice');
    if(!/来电|电话|通话|接听/.test(setup))p.kind.enum=p.kind.enum.filter(k=>k!=='call');
  }
  return out;
}

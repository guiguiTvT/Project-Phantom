import { caseFile, reviews, discussion } from './case-reviews.mjs';
import { guideDetails } from './review-guide.mjs';
import { resultNames } from './drama.mjs';
import { source as embassy } from './landing.mjs';

// A workshop script can use the same case id as a hand-written chapter.
// Its plot must always come from its own scenes, never from that chapter.
export function reviewId(game){
  if(game.edition==='workshop')return null;
  if(game.alert==='wh-flow')return 'wh-flow';
  if(game.book?.endings||game.episode&&!game.book)return game.case.id;
  return null;
}

export function reviewFor(game){
  const id=reviewId(game);
  if(reviews[id])return reviews[id];
  const book=game.book;
  if(book?.script){
    const rows=book.beats;
    const selected=rows.map(r=>[r.prop.label,r.setup]);
    // Preserve edits made by the author, including changed dialogue and props.
    return {moments:selected,actions:[book.lesson,
      '对方说“'+rows[1].press+'”时，可以试试「'+rows[1].check.label+'」。',
      game.case.steps[2]]};
  }
  const s=game.scene;
  return caseFile('最初的消息',s.line,'对方接着说',s.followUp,'打开后看到的要求',s.warning,
    ...game.case.steps.slice(0,3));
}

const stops=[
  ['小满进来后也听到了电话，看到收款页时，她能和你一起核对陈某某是谁。','你让小满先吃，门外的人就听不见他在屋里怎么催你了。哪怕只让朋友坐在身边，也能多个人帮你想想。'],
  ['你一说家里最多能凑三十万，五十万的要求就降了下来。这个价钱是跟着你的家底走的。','你问的是收款人，他却先问家里能出多少，直到最后才发来一个私人账户。'],
  ['妈妈听见的是学校催学费，根本不知道有人正拿“遣返”吓你。','妈妈知道有人拿遣返威胁你，就不会把这笔钱当成学校在催的学费。'],
  ['你一追问陈某某是谁，他就拿回国逼你表态。收款人的身份没核实，账号却已经发给了妈妈。','你先挂断来电，再照浦东公安官网上的号码拨给值班室。这通电话是由你自己拨出去的。'],
  ['三十万转出后，对方马上又要二十万。别继续交钱，联系银行、保存回单并报警。','妈妈还没确认，你就叫停了付款。即使已经填好金额，也随时能停。'],
];

const arrivalActs=[
  ['给小满开门，让她一起听','没有开门，独自留在镜头前'],
  ['说出家里能凑三十万','追问这笔钱究竟交给谁'],
  ['把保证金说成补交学费','把来电的事告诉妈妈'],
  ['继续向来电人确认收款人','挂断来电，自己查号核实'],
  ['让妈妈向个人账户转出三十万','在付款确认前叫停'],
];

function arrivalChoices(frames,answers){
  return frames.filter(f=>f.choice).map(f=>{
    const n=f.choice,b=answers[n]==='B',risk=n===1?b:!b;
    const refused=n===4&&!b&&frames.some(frame=>frame.id==='refuse');
    return {choice:n,time:f.time,question:f.line,label:f.options[Number(b)],risk,
      act:arrivalActs[n-1][Number(b)],
      note:refused?'他只说陈某某是“经手人”，没法证明这个人有权收钱。幸好你没把账号发给妈妈，转头去找了值班室。':stops[n-1][Number(b)],
      retry:{choice:n}};
  });
}

function bookChoices(frames,records,issues,review){
  const rows=[];
  for(const [i,frame] of frames.entries()){
    if(frame.kind==='board'){
      const problem=issues.find(v=>!v.choice&&v.step===frame.step);
      if(problem)rows.push({time:frame.time,question:'现场操作',label:problem.action,
        note:problem.consequence,tip:problem.fix,risk:true,retry:problem});
      continue;
    }
    if(!frame.choice)continue;
    const record=records[frame.choice-1];
    if(!record||record.personal)continue;
    const after=frames[i+1];
    const moment=review.moments[Math.min(2,rows.length)];
    const alternative=record.issue?frame.options.find(label=>label!==record.label):'';
    rows.push({choice:frame.choice,time:frame.time,question:frame.line,label:record.label,
      risk:!!record.issue,note:record.issue||(after?.line?after.who+'　'+after.line:moment[1]),
      tip:alternative?'下次可以选「'+alternative+'」':moment[1],
      retry:{step:frame.choice-1,choice:frame.choice}});
  }
  return rows;
}

export function debrief({game,report,frames,answers,issues=[],records=[],outcome}){
  const landing=report.landingRecap;
  const id=reviewId(game);
  const file=reviewFor(game);
  const decisions=landing?arrivalChoices(frames,answers):bookChoices(frames,records,issues,file);
  const key=landing?.outcome||outcome?.key||(issues.length?'close':'clear');
  const trail=id==='wh-flow'?frames.findIndex(f=>f.trail):-1;
  const ending=trail>=0?frames[trail+1]:frames.at(-2);
  const quote=landing?landing.facts[0]:ending?.line&&ending.line.length<=58?
    (!ending.who||ending.who==='我'?ending.line:ending.who+'说“'+ending.line+'”'):frames.at(-1).line;
  const checkpoint=landing?.checkpoint;
  const {methods,protection,responses,recovery}=guideDetails(id,file,game);
  // A risky last answer can still lead to a last-minute stop. Keep the choice
  // for retries, but never tell the player that a prevented transfer went through.
  const last=decisions.at(-1);
  const stopped=!!(recovery&&key==='close'&&last?.risk&&last.choice);
  if(stopped){
    last.note=methods.at(-1)[2];
  }
  // Personal story choices and board attempts are not part of the three case decisions.
  let turn=0;
  const plays=decisions.map(d=>{
    if(!responses||!d.choice)return d;
    const response=responses[turn++];
    if(!response)return d;
    const [safe,reason,danger]=response;
    if(!d.risk)return {...d,act:safe,note:reason};
    return {...d,act:stopped&&d===last?'差点'+recovery[0]:danger,tip:'下次可以'+safe+'。'};
  });
  const highlights=plays.filter(d=>!d.risk);
  const risks=plays.filter(d=>d.risk);
  if(stopped)highlights.push({act:recovery[1],note:recovery[2]});
  if(landing){
    // These are consequences the player actually saw, not additional decisions.
    if(key==='lost'){
      highlights.unshift({act:'停止补款，联系银行并报警',note:'妈妈联系了转账银行，你和小满把聊天记录和转账回单交给了当地警方。三十万仍待追查，先别再交那笔二十万。'});
    }else{
      const dialed=frames.find(f=>f.id==='dial');
      const call={act:'独立回拨，核实对方身份',note:'你照官网号码拨通了浦东公安值班室，接线员确认没有给你打过电话。你留好了来电和聊天记录。'};
      const choice=highlights.findIndex(d=>d.choice===4);
      if(choice!==-1)highlights[choice]={...call,time:dialed?.time};
      else highlights.push({...call,time:dialed?.time});
    }
  }
  const headline=landing
    ?key==='lost'?'三十万已转出，你及时求助':answers[5]==='B'?'付款前一刻，你叫停了妈妈':answers[3]==='B'?'你告诉了妈妈实情，三十万没有转出':'你在转账前核实了来电'
    :id==='wh-flow'?(key==='lost'?'两万元刷给了汽配店，陈女士没收到退款':'你没刷那两万元，钱还在卡里')
    :key==='lost'?'这次没能拦住骗局':key==='clear'?'你识破了骗局':'你及时停了下来';
  const focus=decisions.findIndex(d=>checkpoint?d.choice===checkpoint:d.risk);
  return {...file,methods,protection,highlights,risks,headline,decisions,key,id,quote,landing,focus:Math.max(0,focus),label:resultNames[key],
    title:game.book?.title||game.episode?.title||game.name,
    correction:landing?(checkpoint?{choice:checkpoint}:null):issues[0]};
}

export function teachingReview(game){
  const file=reviewFor(game);
  const title=game.book?.title||game.episode?.title||game.name;
  const id=reviewId(game);
  const [audience,...topics]=discussion[id]||[game.config.audience,
    '刚收到消息的时候，你最想赶紧办成什么事？',
    '看到“'+file.moments[1][0]+'”，你会先找谁问问？',
    '如果朋友已经照做，你会先陪他做什么？'];
  const source=id==='police'?{...embassy,date:'2025-07-14'}:game.source;
  const flags=id==='police'?game.episode?.flags||game.case.flags:
    id?file.moments.map(([label])=>label):game.case.flags;
  const copy='今天玩了《'+title+'》。'+[file.actions[0],file.actions[2]].map(t=>/[。？！]$/.test(t)?t:t+'。').join(' ');
  return {title,opening:game.book?.lead||game.episode?.lead||game.rounds[0].context,
    flow:file.moments.map(([,text])=>text),audience,topics,flags,steps:file.actions,source,copy};
}

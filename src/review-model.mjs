import { caseFile, reviews, arrivalEarly, discussion } from './case-reviews.mjs';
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

export function reviewFor(game,early=false){
  const id=reviewId(game);
  if(id==='police'&&early)return arrivalEarly;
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
  ['对方先让你查过官网，等电话响起时，很容易把查到的名字和来电的人当成同一个人。','你照官网的号码拨过去，才听到值班室亲口说，他们没打过这通电话。'],
  ['你关掉视频给小满开了门。后来她也听见了对方怎么说，能帮你对照细节。','你让小满先吃，门外的人就听不见他在屋里怎么催你了。哪怕只让朋友坐在身边，也能多个人帮你想想。'],
  ['你一说家里最多能凑三十万，五十万的要求就降了下来。这个价钱是跟着你的家底走的。','你问的是收款人，他却先问家里能出多少，直到最后才发来一个私人账户。'],
  ['妈妈听见的是学校催学费，根本不知道有人正拿“遣返”吓你。','你删掉了补学费的草稿，妈妈知道了电话的事，能和你一起查是谁要收钱。'],
  ['问到收款人，王警官还是说不清陈某某在哪儿工作。你可以先把收款页关掉，让妈妈等你电话。','你让妈妈别转钱，挂断来电，按浦东公安官网的号码拨给了值班室。'],
  ['三十万转出后，对方马上又要二十万。别继续交钱，联系银行、保存回单并报警。','妈妈还没确认，你就叫停了付款。即使已经填好金额，也随时能停。'],
];

function arrivalChoices(frames,answers){
  return frames.filter(f=>f.choice).map(f=>{
    const n=f.choice,b=answers[n]==='B',risk=[1,3,4,6].includes(n)?!b:n===2&&b;
    return {choice:n,time:f.time,question:f.line,label:f.options[Number(b)],risk,
      note:stops[n-1][Number(b)],retry:{choice:n}};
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
      tip:alternative?'还可以试试　'+alternative:moment[1],
      retry:{step:frame.choice-1,choice:frame.choice}});
  }
  return rows;
}

export function debrief({game,report,frames,answers,issues=[],records=[],outcome}){
  const landing=report.landingRecap;
  const id=reviewId(game);
  const file=reviewFor(game,!!landing&&answers[1]==='B');
  const decisions=landing?arrivalChoices(frames,answers):bookChoices(frames,records,issues,file);
  const key=landing?.outcome||outcome?.key||(issues.length?'close':'clear');
  const trail=id==='wh-flow'?frames.findIndex(f=>f.trail):-1;
  const ending=trail>=0?frames[trail+1]:frames.at(-2);
  const quote=landing?landing.facts[0]:ending?.line&&ending.line.length<=58?
    (!ending.who||ending.who==='我'?ending.line:ending.who+'说“'+ending.line+'”'):frames.at(-1).line;
  const checkpoint=landing?.checkpoint;
  const focus=decisions.findIndex(d=>checkpoint?d.choice===checkpoint:d.risk);
  return {...file,decisions,key,id,quote,focus:Math.max(0,focus),label:resultNames[key],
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
  const flags=id&&id!=='police'?file.moments.map(([label])=>label):game.case.flags;
  const copy='今天玩了《'+title+'》。'+[file.actions[0],file.actions[2]].map(t=>/[。？！]$/.test(t)?t:t+'。').join(' ');
  return {title,opening:game.book?.lead||game.episode?.lead||game.rounds[0].context,
    flow:file.moments.map(([,text])=>text),audience,topics,flags,steps:file.actions,source,copy};
}

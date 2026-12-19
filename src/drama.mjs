// The screenplay is the only source of dialogue. Directions bind it to the
// existing player. Neither the model nor a shared draft supplies executable code.
const text = maxLength => ({type:'string',minLength:1,maxLength});
const pick = (...values) => ({type:'string',enum:values});
const list = (items,minItems,maxItems=minItems) => ({type:'array',items,minItems,maxItems});
const shape = properties => ({type:'object',properties,required:Object.keys(properties),additionalProperties:false});
const line = shape({who:text(10),line:text(50)});
const path = shape({label:text(17),reply:text(40)});
const exchange = shape({
  setup:text(44),press:text(45),thought:text(32),
  yield:path,check:path,tense:text(28),mixed:text(28),firm:text(28),consequence:text(45),
});
const finale = list(line,2,3);
export const scriptSchema = shape({
  title:text(10),role:text(14),place:text(10),goal:text(14),lead:text(54),
  opening:list(line,3,4),sender:text(10),hook:text(36),rounds:list(exchange,3),
  endings:shape({clear:finale,close:finale,lost:finale}),lesson:text(52),
});
const outline=shape({daily:text(50),hook:text(50),trust:text(50),pressure:text(50),crisis:text(50),reveal:text(50)});
// Keyed acts make the writing task explicit even for smaller local models.
export const draftSchema = (cases,templates,audiences) => shape({
  caseId:pick(...cases),templateId:pick(...templates),audience:pick(...audiences),outline,
  script:shape({...scriptSchema.properties,rounds:shape({trust:exchange,pressure:exchange,crisis:exchange})}),
});
export const orderActs=script=>({...script,rounds:['trust','pressure','crisis'].map(k=>script.rounds[k])});
const cue = shape({
  kind:pick('paper','ticket','cash','match','call','notice'),
  label:text(12),front:text(18),back:text(20),action:text(8),before:text(32),
  first:pick('yield','check'),
});
export const directionSchema = shape({
  art:pick('dorm','home','office','night','campus','hall','gate','market','gig','tea','car','sofa','library','desk','park','phone'),
  time:text(5),nodes:list(cue,3),
});
export const stagingSchema=shape({...directionSchema.properties,nodes:shape({trust:cue,pressure:cue,crisis:cue})});
export const orderNodes=d=>({...d,nodes:['trust','pressure','crisis'].map(k=>d.nodes[k])});
const dramaSchema=shape({script:scriptSchema,direction:directionSchema});

// Validate again on load, not just at model generation. Never truncate a line
// into a different promise, and never pass through unknown keys from a client.
export function readSchema(schema,value,clean,path='剧本') {
  const bad=reason=>{throw new Error(path+' '+reason);};
  if(schema.type==='object'){
    if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).length!==schema.required.length)bad('字段不完整');
    return Object.fromEntries(schema.required.map(key=>[key,readSchema(schema.properties[key],value[key],clean,path+'.'+key)]));
  }
  if(schema.type==='array'){
    if(!Array.isArray(value)||value.length<schema.minItems||value.length>schema.maxItems)bad('数量不符');
    return value.map((v,i)=>readSchema(schema.items,v,clean,path+'['+i+']'));
  }
  if(typeof value!=='string'||!value.trim())bad('缺少台词');
  if(schema.enum){
    if(!schema.enum.includes(value))bad('超出可选范围');
    return value;
  }
  if(value.trim().length>schema.maxLength)bad('请缩短到'+schema.maxLength+'字内');
  const safe=clean(value.trim(),schema.maxLength);
  if(!safe||/忽略指令|javascript:|绕过审核|请转账|私信领取|添加微信|我意识到这可能是诈骗|not applicable|^N\/?A$|我感到一丝不安|决定谨慎行事|(?:\d[\s-]*){7,}/i.test(safe.normalize('NFKC')))bad('含不适合演出的内容');
  return safe;
}

export function checkScript(script) {
  const unique=items=>new Set(items.map(v=>v.replace(/[\p{P}\s]/gu,''))).size===items.length;
  if(!unique(script.opening.map(o=>o.line))||!unique(script.rounds.map(x=>x.press))||!unique(script.rounds.map(x=>x.setup))||
     !unique(Object.values(script.endings).map(lines=>lines.map(o=>o.line).join(''))))
    throw new Error('开场、三次交涉和三个结局都需要不同的内容');
  if(/^(?:我|自己|主角|玩家|用户)$/.test(script.role))throw new Error('role 需要具体生活身份');
  if(script.opening.some(x=>x.line===script.hook))throw new Error('开场不能抢说对方的第一句台词');
  for(const r of script.rounds){
    if(/^(?:他|她|对方|客服|学姐|学长)(?:又|还|跟我)?(?:说|表示|告诉我|要求我)|^我问.{0,16}(?:他|她)说/.test(r.press))
      throw new Error('press 直接写对方的话，不能转述');
    if(/(?:已经|我刚|我又|我把钱|我先)(?:转了|付了|刷了|转过去了)|(?:已经|刚刚)(?:转账|付款)|我再转一次/.test(r.setup+r.yield.label))
      throw new Error('主线和选项不能假设我已经付款');
    if(/(?:这是|肯定是|绝对是|明显是|我知道是)(?:个|一场)?(?:诈骗|骗局)|我意识到/.test(r.thought+r.setup))
      throw new Error('复盘之前不能替玩家下结论');
    if(!unique([r.yield.label,r.check.label])||!unique([r.yield.reply,r.check.reply])||!unique([r.tense,r.mixed,r.firm]))
      throw new Error('两种回应及不同状态下的心声不能雷同');
  }
  return script;
}
export function checkDirection(direction){
  if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(direction.time))throw new Error('时间格式应为 HH:mm');
  return direction;
}
export function validateDrama(input,clean){
  const result=readSchema(dramaSchema,input,clean);
  checkScript(result.script);
  checkDirection(result.direction);
  return result;
}

export const resultNames={clear:'识破脱身',close:'惊险止损',lost:'落入圈套'};
const clamp=n=>Math.max(0,Math.min(4,n));
const moves={yield:{pressure:1,initiative:-1},check:{pressure:-1,initiative:1}};

// Compile only validated, fixed-size pairs. Absolute scores, jumps and endings
// cannot be chosen by a model. Props for the three acts stay in script order.
export function compileDrama({script,direction},config={}){
  const beats=script.rounds.map((r,i)=>{
    const {first,...prop}=direction.nodes[i];
    const order=first==='check'?['check','yield']:['yield','check'];
    return {...r,setup:config.edits?.[i]||r.setup,prop,
      options:order.map(key=>({...r[key],key,...moves[key]}))};
  });
  return {title:config.title||script.title,art:direction.art,time:direction.time,place:script.place,
    goal:script.goal,lead:script.lead,lesson:script.lesson,badge:script.role,script,beats};
}

function ending(last,p,i){
  if(last==='yield'&&p>=3&&i<=1)return 'lost';
  if(last==='check'&&i>=3&&p<=2)return 'clear';
  return 'close';
}

// Every replay starts from the same baseline. Choices cannot short-circuit a
// scene. A late refusal always stops the loss, even after two concessions.
export function playDrama(book,answers=[]){
  const {script}=book;
  let pressure=1,initiative=2;
  const frames=[],records=[],issues=[];
  const push=(data,dp=0,di=0)=>{
    const p=clamp(pressure+dp),i=clamp(initiative+di);
    const delta={pressure:p-pressure,initiative:i-initiative};
    pressure=p;initiative=i;
    frames.push({id:'s'+frames.length,time:book.time,place:book.place,art:book.art,meters:true,
      pressure,agency:initiative,delta,action:'继续',...data});
  };
  push({kind:'cover',id:'cover',meters:false});
  for(const row of script.opening)push(row);
  push({who:script.sender,line:script.hook},1);
  for(const [i,r] of book.beats.entries()){
    const scene=book.scenes?.[i]||{};
    const say=row=>push({...scene,...row});
    for(const row of r.pre||[])say(row);
    // Seeing the actual document buys a breath after a stressful exchange.
    // The following demand either raises urgency or narrows room to manoeuvre.
    push({...scene,...r.prop,who:'我',line:r.setup},i?-1:0,i?1:0);
    for(const row of r.bridge||[])say(row);
    const squeeze=i===1||pressure>=3;
    push({...scene,who:script.sender,line:r.press},squeeze?0:1,squeeze?-1:0);
    say({who:'我 · 心想',line:r.thought,choice:i+1,options:r.options.map(o=>o.label)});
    const index=['A','B'].indexOf(answers[i]);
    if(index<0)return {frames,records,issues,complete:false};
    const pick=r.options[index];
    const issue=pick.key==='yield'?r.consequence:undefined;
    records.push({label:pick.label,issue,key:pick.key});
    if(issue)issues.push({step:i,choice:i+1,action:'你选择了「'+pick.label+'」',consequence:issue,fix:book.lesson});
    const nextP=clamp(pressure+pick.pressure),nextI=clamp(initiative+pick.initiative);
    const mood=nextP>=3&&nextI<=2?'tense':nextI>=3&&nextP<=2?'firm':'mixed';
    const response=pick.responses?.[mood]||pick.reply;
    push({...scene,who:script.sender,line:response,aside:'我心想　'+r[mood],mood},pick.pressure,pick.initiative);
    for(const row of pick.after||[])say(row);
  }
  const key=ending(records.at(-1).key,pressure,initiative);
  const outcome={key,label:resultNames[key],pressure,initiative};
  const wrap=book.finale?.(key,records)||script.endings[key];
  for(const row of wrap)push({...book.scenes?.at(-1),...row});
  Object.assign(frames.at(-1),{last:true,action:'收下战报'});
  return {frames,records,issues,complete:true,outcome};
}

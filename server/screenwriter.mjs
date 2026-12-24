import { draftSchema, stagingSchema, orderActs, orderNodes, readSchema, checkScript, checkDirection, compileDrama, playDrama } from '../src/drama.mjs';
import { validatePublicText } from '../src/engine.mjs';
import { dialogue } from '../src/dialogue.mjs';
import { AUDIENCES } from '../src/data.mjs';
import { FORMATS, defaultFormat, inferFormat } from '../src/micro.mjs';

import { WORKSHOP_SYSTEM, EDITOR_SYSTEM, boundaries, screenplay, staging, workshopTask, teachingTask } from './prompts.mjs';
import { writingBrief } from './materials.mjs';
export { WORKSHOP_SYSTEM } from './prompts.mjs';

import { writingFormat, unpackDraft, shotFormat, looksIncomplete } from './writing-format.mjs';

// The exemplar is complete but in dialogue form, so the model learns the
// pacing without continuing an unrelated JSON document at the same key.
export const example=[
  {role:'user',content:'帮我写一局扫码领赠品，给路过校园展位的大学生玩。'},
  {role:'assistant',content:`《缺的那一枚》
开场｜我在学校画插画，今天是社团摆摊的最后一天。妹妹明天过生日，我想给她集齐一套小鸟徽章。她最喜欢的那只白鹭，偏偏没换到。展位边有个挂工作牌的人朝我挥手。
志愿者：等一下，你找的是这只吗？
第一轮｜我看到他手里那只白鹭，翅膀上还有一点金漆。
志愿者：刚从箱子底下找出来的，你要的话我帮你留着。
我想：妹妹把这只鸟画满了半本作业本。
愿意留一枚 → 那我先放在手边。问归哪个社团 → 我是来帮忙的，牌子还没换。
第二轮｜摊位海报写着当场换领，他手机上的领取页却要求登记。
志愿者：备用的得另记一笔，不然我们收摊对不上数。
我想：这么多人在等，我还要问吗？
看看要填什么 → 你先看一眼。问能不能在摊位登记 → 那边的本子已经收走了。
第三轮｜页面弹出读取通讯录的请求。
志愿者：大家用的都是这个页面，排在后面的也想换。
我想：送妹妹一只鸟，怎么扯上了我的联系人？
犹豫着继续 → 我给你挡一下太阳。去问摊主 → 人家正忙着装箱呢。
识破｜摊主看了看工作牌，说这是上届的，展位从来没设线上登记。我用自己的画和同学换到了最后一只。
止损｜我在授权前收起手机。晚上我把白鹭画在生日卡上，妹妹说她更喜欢这只。
失误｜我点了允许，联系人信息已经暴露。我撤销授权，留好页面记录并提醒同学，徽章却没拿到。
复盘｜怕扫兴让我差点忽略权限范围，领取小礼物用不到通讯录。`},
];

const lens={chat:'私信或电话',evidence:'对照原件和新消息',clues:'图文里的细节',transfer:'账单和收据',
  puzzle:'逐层揭开的证据',roles:'来自旁人的线索',privacy:'个人资料的可见范围',wire:'来电和通话记录'};

// The first model has no mechanic to write towards. Match the finished
// evidence to a presentation style, using the catalog only as a fallback.
export function planShots(caseId,script,preference){
  const evidence=script.rounds.map(r=>r.setup).join(' ');
  const inferred=[
    ['wire',/来电|电话|通话|录音/],
    ['privacy',/授权|通讯录|验证码|口令|共享屏幕/],
    ['evidence',/对不上|不一致|两份|同头像|对照|实名|本人证件|不符|原招聘/],
    ['transfer',/到账|垫付|垫钱|收款人|收款账户|账户名|付款单/],
    ['puzzle',/截图|订单|合同|凭证|清单/],
    ['roles',/同事|另一个人|供应商|家长群/],
    ['chat',/消息|私信|聊天|群里/],
  ].find(([,pattern])=>pattern.test(evidence));
  const templateId=preference||inferred?.[0]||defaultFormat(caseId);
  return {templateId,分镜偏好:lens[templateId],参考玩法:FORMATS.find(x=>x.id===templateId).name};
}

// Additional checks apply only to fresh generations, never to saved/user-edited chapters.
export function checkDraft(value){
  const script=checkScript(orderActs(value.script));
  if(/(?:删掉|删除|清空|清除|销毁)(?:了|所有|全部|我的|这份|相关|这些|所有的|双方的|和对方的|手机里的){0,3}(?:聊天|交易|通话|转账|对话|证据|记录|截图)/.test(JSON.stringify(script.endings)))
    throw Error('结局要保留证据，不能删除聊天或交易记录。');
  if(/用自己的画和同学换|缺的那一枚|小鸟徽章|白鹭画在生日卡|装礼物的盒子还空着一格|摊主看了看工作牌|我点了允许，联系人信息已经暴露|问归哪个社团|牌子还没换|那我先放在手边|问能不能在摊位登记|去问摊主/.test(JSON.stringify(script)))throw Error('另写全新的场景，不要复制示范的角色、物品、选项和结尾。');
  if([script.title,script.role,script.goal,script.lesson].some(looksIncomplete)||
     script.rounds.some(r=>[r.yield.label,r.check.label].some(s=>looksIncomplete(s)||s.length>=16&&/[我你他她这那了没到能会们什]$/.test(s))))
    throw Error('别截断句子。身份和选项用简短词组，完整写完书名号和最后一句。');
  if(/(?:用备用金|我先垫付|改用私人账户|我自己垫|借了钱来弥补)/.test(JSON.stringify(script.endings)))
    throw Error('核实后应暂停有争议的操作，不要写成换人垫付。');
  const seen=new Set(),answers=new Set();
  for(const r of script.rounds){
    if (/(?:再转一|再付一|再垫一|再补一|转第二笔)/.test(r.yield.label))
      throw Error('选择只能表达犹豫或追问，不能假设玩家已经付过钱。');
    for(const action of [r.yield,r.check]){
      const key=action.label.replace(/[\p{P}\s]/gu,'');
      if(seen.has(key))throw Error('三轮的回应不能原样重复，每轮要针对一个不同的线索做决定。');
      seen.add(key);
      const answer=action.reply.replace(/[\p{P}\s]/gu,'');
      if(answer.length>=6 && answers.has(answer))throw Error('对方重复了之前的回答。每轮必须回应玩家这一句具体的问题。');
      answers.add(answer);
    }
  }
  const narration=[...script.opening,...script.endings.clear,...script.endings.close].map(l=>l.line);
  for(const r of script.rounds)narration.push(r.setup,r.thought,r.yield.label,r.check.label,r.tense,r.mixed,r.firm);
  for(const line of narration){
    if(/(?:我|已|刚).{0,6}(?:转过去了|转回去了|付了款|垫了钱|把钱转过去了|转完钱|转了账)|(?:转账|付款|支付|垫款)(?:成功|完成|后)|又转了一笔|无法追回|钱已(?:经)?(?:转|付|打)/.test(line))
      throw Error('提前写了已完成的风险操作。前面只能犹豫或准备，只有 lost 允许真实损失。');
  }
}

export function checkProps(value,script){
  checkDirection(value);
  for(const [act,prop] of Object.entries(value.nodes)){
    const setup=script?.rounds[act]?.setup;
    if(setup&&[prop.label,prop.front,prop.back,prop.before].some(line=>
      (line.match(/\d+(?:\.\d+)?/g)||[]).some(n=>!(setup.match(/\d+(?:\.\d+)?/g)||[]).includes(n))))
      throw Error('分镜不能补写当轮剧本未出现的金额或数字。');
    if(/^(?:扫|点开链接|付款|支付|汇款|转账|授权|提交|同意|添加)/.test(prop.action))
      throw Error('道具按钮只能查看，不能代表玩家完成支付、授权或扫码。');
    for(const line of [prop.front,prop.back,prop.before]){
      if(looksIncomplete(line))
        throw Error('道具文字像截掉的半句话。标题用短名词，内容十二字以内，不加引号。');
    }
  }
}

export function stagePrompt({editor=false,writing=true,teaching=false,retry='' }={}){
  const role=editor?EDITOR_SYSTEM:WORKSHOP_SYSTEM;
  return [role,boundaries,writing&&!editor&&teaching&&teachingTask,writing?screenplay:staging,retry].filter(Boolean).join('\n\n');
}

// A constrained model may hit a field limit midway through a second
// sentence. Keep complete sentences only. A fragment without a complete
// sentence is sent back to the writer rather than invented by the client.
function finishLine(line,limit){
  if(line.length<limit-1 || /[。？！!?…」”]$/u.test(line))return line;
  const complete=line.match(/^.*[。？！!?]/u)?.[0];
  if(complete && !looksIncomplete(complete))return complete;
  if(looksIncomplete(line) || /[但却又才因还没是我不在你和他她的就这那把说向要能也有一]$/u.test(line))
    throw Error('有句子超长且未写完。每句只写一个意思，心声不超过二十字。');
  return line;
}

export function finishScriptLines(script){
  script.lead=finishLine(script.lead,46);
  script.hook=finishLine(script.hook,36);
  for(const row of script.opening)row.line=finishLine(row.line,43);
  for(const r of Object.values(script.rounds)){
    for(const [key,limit] of Object.entries({setup:44,press:42,thought:31,tense:27,mixed:27,firm:27,consequence:43})){
      r[key]=finishLine(r[key],limit);
    }
    for(const path of [r.yield,r.check])path.reply=finishLine(path.reply,36);
  }
  for(const row of Object.values(script.endings).flat())row.line=finishLine(row.line,46);
}

export function modelChat({request=fetch,base,model,onReady,signal}){
  return async ({system,input,schema,tokens,example,suffix,attempt})=>{
    const response=await request(base+'/api/chat',{
      method:'POST',headers:{'Content-Type':'application/json'},
      signal:signal?AbortSignal.any([signal,AbortSignal.timeout(150000)]):AbortSignal.timeout(150000),
      body:JSON.stringify({model,think:false,stream:false,keep_alive:'15m',format:schema,
        messages:[{role:'system',content:system},...example,{role:'user',content:JSON.stringify(input)+'\n'+suffix}],
        options:{seed:42+attempt,temperature:example.length ? .72 : .38,repeat_penalty:1.09,repeat_last_n:700,top_p:.9,num_ctx:16384,num_predict:tokens}}),
    });
    if(!response.ok)throw new Error('模型未就绪');
    const json=await response.json();
    onReady?.();
    return JSON.parse(json.message.content);
  };
}

export async function generatePhase(chat,input,schema,editor=false){
  let retry='';
  const writing=Boolean(schema.properties.script);
  const validate=writing?checkDraft:value=>checkProps(value,input.script);
  const tokens=writing?3300:1200;
  const format=writing?writingFormat(schema,input):shotFormat(schema,input.script);
  for(let attempt=0;attempt<2;attempt++){
    try{
      const teaching=input.需求类型==='课堂讲解';
      const data=await chat({system:stagePrompt({editor,writing,teaching,retry}),input,schema:format,tokens,attempt,
        example:writing&&!editor?example:[],suffix:writing&&!editor?workshopTask:''});
      const raw=writing?unpackDraft(data,format):data;
      // Canonical drafts from the older adapter include a format. If present
      // validate it, then discard it so it cannot dictate the storyboard.
      const spec=writing&&!editor&&!Object.hasOwn(raw||{},'templateId')?
        {...schema,required:schema.required.filter(key=>key!=='templateId')}:schema;
      const output=readSchema(spec,raw,validatePublicText);
      if(writing&&!editor){
        finishScriptLines(output.script);
        if(teaching){
          const s=output.script;
          if(output.caseId==='cashback'&&s.opening.slice(0,3).some(row=>/这单|这笔佣金|接单|试单|派单员|任务群|这份兼职/.test(row.line)))
            throw Error('前三句只写生活目标和耽搁的代价，此时没有订单或佣金，第四句才第一次接触兼职。');
          // In a first-contact story the trial task hasn't happened yet.
          // Preserve an existing balance if the author's material establishes it.
          if(output.caseId==='cashback'&&/第一单|第一笔小额佣金/.test(s.rounds.trust.setup)
            &&/(?:之前|上次|上一单|先前|前面).{0,6}(?:佣金|报酬|本金|余额|垫款)/.test(s.hook)
            &&!/(?:之前|上次|上一单|先前|已垫|已付|欠款)/.test(input.素材))
            s.hook='你是第一次接单吧？第一单是试做的，报酬单独结。';
          if(/(?:诈骗|骗局|骗子|反诈|刷单|冒充(?:客服|老师|领导|警察)|杀猪盘|课堂演练|今天[给来].{0,6}讲|我是.{0,5}(?:班主任|授课老师|辅导员))/.test([s.title,s.lead,s.goal,...s.opening.map(x=>x.line)].join('\n')))
            throw Error('开场只交代具体的日常目标、耽搁的代价和对方的自称。把骗术分类、授课要求和风险结论留到复盘。兼职场景只称兼职。');
        }
        const sampleMotifs=['白鹭','小鸟徽章','收摊','展位'];
        if(sampleMotifs.some(t=>!input.素材.includes(t)&&JSON.stringify(output.script).includes(t)))
          throw Error('请舍弃范稿中的物品、地点和人物，仅依据本次素材安排场景。');
        // Do not turn destruction of evidence into a successful intervention.
        for(const row of output.script.endings.close){
          row.line=row.line.replace(/我(?:删掉|删除|清空)了((?:聊天|交易|通话|转账|对话)记录)/g,'我保存了$1');
        }
      }
      validate(output);
      return output;
    }catch(error){
      if(attempt||error.name==='AbortError'||error.name==='TimeoutError'||error.name==='TypeError'||error.message==='模型未就绪')throw error;
      retry='请重新生成本阶段。'+(error.name==='SyntaxError'?'请返回完整的 JSON。':error.message);
    }
  }
}

export function verifyPaths(drama){
  const book=compileDrama(drama);
  const endings=new Set();
  for(const a of ['A','B'])for(const b of ['A','B'])for(const c of ['A','B']){
    const path=playDrama(book,[a,b,c]);
    if(!path.complete||path.records.length!==3)throw new Error('剧本无法完整演出');
    endings.add(path.outcome.key);
  }
  if(endings.size!==3)throw new Error('三个结局必须都可以到达');
}

export async function writeGame({text,cards,preference,audience,materials=[],onlineSources=[],reference,cardOnly,chat}){
  const draft=draftSchema(cards.map(c=>c.id),FORMATS.map(x=>x.id),audience?[audience]:AUDIENCES);
  const {caseId,audience:target,script:written,outline}=await generatePhase(chat,
    writingBrief(text,audience,materials,cards,onlineSources,reference,cardOnly),draft);
  const script=orderActs(written);
  const plan=planShots(caseId,script,preference||inferFormat(text));
  const {templateId}=plan;
  const matched=materials.find(m=>m.caseId===caseId);
  const direction=orderNodes(await generatePhase(chat,{outline,script:written,...plan,
    参考案卡:matched?.topic},stagingSchema));
  const drama={script,direction};
  verifyPaths(drama);
  const [a,b,c]=direction.nodes;
  // Keep the existing public card, illustration, poster and teaching contract.
  const story={drama,intro:script.lead,sender:script.sender,line:script.hook,venue:script.place,
    caption:a.label,comparison:c.label,warning:c.back,followUp:script.rounds[0].check.reply,
    clue1:b.back,clue2:c.back,mistake:dialogue(caseId).consequence};
  return {caseId,templateId,audience:target,story,outline};
}

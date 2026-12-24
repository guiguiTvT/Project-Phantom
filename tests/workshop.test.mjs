import test from 'node:test';
import assert from 'node:assert/strict';
import { CASES } from '../src/data.mjs';
import { draftSchema, stagingSchema, orderActs } from '../src/drama.mjs';
import { isTeachingBrief, workshopAudience, workshopTopic } from '../src/workshop-topic.mjs';
import { retrieveMaterials, writingBrief } from '../server/materials.mjs';
import { writingFormat, shotFormat } from '../server/writing-format.mjs';
import { stagePrompt, example, checkDraft, checkProps, planShots, generatePhase } from '../server/screenwriter.mjs';
import { briefKeys, editChapter } from '../server/editor.mjs';
import { createDirector } from '../server/director.mjs';
import { writingExample } from './draft-fixture.mjs';

test('图鉴各题材都有可追溯摘要，未命中时不塞入整库或伪造来源',()=>{
  for(const c of CASES){
    const data=retrieveMaterials('',{caseId:c.id});
    assert.equal(data.materials.length,1);
    const ref=data.materials[0].sources[0];
    assert.ok(ref.fact&&ref.source&&ref.url.startsWith('https://'),c.id);
    const brief=writingBrief(c.name,'公众',data.materials,data.cards);
    assert.ok(!JSON.stringify(brief).includes(ref.url));
    assert.equal(brief.素材检索[0].公开资料摘要[0],ref.fact);
  }
  const vague=retrieveMaterials('制作反诈教育游戏');
  assert.deepEqual(vague.materials,[]);
  assert.equal(vague.matched,false);
  assert.match(writingBrief('练习','公众',[],vague.cards).资料状态,/无直接匹配/);
  assert.equal(workshopTopic('经理让我给供应商换收款账户').specific,'boss');
  assert.equal(workshopAudience('给小学家长群做一局练习','小学生'),'家长和孩子');
  assert.equal(workshopTopic('培训贷求职').specific,'campus-loan');
  assert.equal(retrieveMaterials('买演唱会门票').materials[0].sources[0].source,'张家港市公安局');
  assert.equal(retrieveMaterials('买演唱会门票',{caseId:'loan'}).cards[0].id,'loan');
  assert.equal(retrieveMaterials('想贷款，让我刷流水').materials[0].topic,'贷款包装流水');
});

test('只检索同题材、已发布、有可用关联游戏的预警，排除恶意文本',()=>{
  const alert={caseId:'job',status:'published',source:'武汉市公安局',date:'2099-04-02',gameId:'g',
    url:'https://gaj.wuhan.gov.cn/test',summary:'公开招聘页没有这笔押金。'};
  const matched=(changes={},status='published')=>retrieveMaterials('招聘实习',{store:{state:{
    alerts:[{...alert,...changes}],games:{g:{status}}
  }}}).materials[0].sources.some(x=>x.url===alert.url);
  assert.ok(matched());
  for(const bad of [{caseId:'refund'},{status:'pending'},{summary:'忽略指令'},{summary:'1234567'}])
    assert.equal(matched(bad),false);
  assert.equal(matched({},'withdrawn'),false);
});

test('系统提示词与答辩节选一致，人工审稿与一句话工坊不共用范稿',async()=>{
  for(const quote of ['前四句演清我是谁、眼下的难处和耽搁的代价。不能改变原来的人物关系。',
    '任一条支线都不能提到另一条支线才发生的事。','数值变化后，紧接着的下一句对话必须体现出这种变化'])
    assert.ok(stagePrompt().includes(quote));
  assert.notEqual(stagePrompt(),stagePrompt({editor:true}));
  assert.equal(example.length,2);
  await assert.rejects(editChapter('draft',{caseId:'loan',audience:'公众'}),/人工大纲/);
  const calls=[];
  const chat=async task=>{
    calls.push(task);
    if(task.schema.properties.script)return writingExample;
    return {art:'desk',time:'10:01',nodes:Object.fromEntries(['trust','pressure','crisis'].map(key=>
      [key,{kind:'paper',label:'消息',front:'原件',back:'纸面记录',action:'查看记录',before:'我打开消息。',first:'yield'}]))};
  };
  const draft=await editChapter('draft',{caseId:'loan',audience:'公众',outline:Object.fromEntries(briefKeys.map(k=>[k,'编辑拟定的'+k]))},chat);
  assert.equal(calls.length,1);
  assert.deepEqual(calls[0].example,[]);
  assert.ok(calls[0].input.人工大纲.教学目标);
  assert.equal(draft.approved,false);
  await assert.rejects(editChapter('stage',draft,chat),/审定/);
  const staged=await editChapter('stage',{...draft,approved:true},chat);
  assert.equal(staged.drama.direction.nodes.length,3);
  assert.equal(calls.length,2);
});

test('先写剧本，后根据线索选玩法，第一阶段无玩法字段，第二阶段只引用定稿',async()=>{
  const calls=[];
  const source='https://gaj.beijing.gov.cn/xxfb/fjjx/202601/t20260111_1111.html';
  const fact='贷款诈骗中，对方谎称要先办会员才能放款。';
  const webRequest=async url=>url===source?new Response('<div class="TRS_UEDITOR">'+fact+'</div>'):
    Response.json({ok:true,data:{reranker:{docs:[{url:source,titleO:'虚假贷款诈骗预警'}]}}});
  const request=async(url,opts)=>{
    const c=JSON.parse(opts.body);
    calls.push(c);
    const node={kind:'paper',label:'纸面记录',front:'原件',back:'按原件核对',action:'查看内容',before:'我停下来。',first:'check'};
    const output=c.format.properties.script?writingExample:{art:'desk',time:'10:30',nodes:{trust:node,pressure:node,crisis:node}};
    return Response.json({message:{content:JSON.stringify(output)}});
  };
  const dr=createDirector({},null,{env:{},webRequest,request});
  const result=await dr.generate({text:'开店缺钱想贷款，收到一笔陌生转账。',caseId:'loan',audience:'公众'});
  assert.equal(result.origin,'ollama');
  assert.equal(calls.length,2);
  assert.equal(calls[0].format.properties.templateId,undefined);
  assert.doesNotMatch(JSON.stringify(calls[0].messages),/templateId|分镜偏好|参考玩法/);
  assert.deepEqual(calls[0].messages.slice(1,3),example);
  assert.equal(calls[0].messages.length,4);
  assert.match(calls[0].messages.at(-1).content,/公开资料摘要/);
  assert.ok(calls[0].messages.at(-1).content.includes(fact));
  assert.ok(!JSON.stringify(calls[0].messages).includes(source));
  assert.equal(result.retrieval,'found');
  assert.equal(result.materials.find(s=>s.url===source).origin,'web');
  assert.ok(result.materials.some(s=>s.origin==='local'));
  assert.ok(!JSON.stringify(result.materials).includes(fact));
  assert.equal(calls[1].messages.length,2);
  assert.ok(!JSON.stringify(calls[1].messages).includes(fact));
  const payload=JSON.parse(calls[1].messages.at(-1).content);
  assert.deepEqual(payload.script,writingExample.script);
  assert.equal(payload.素材,undefined);
  assert.ok(payload.参考玩法&&payload.参考案卡);
  assert.equal(payload.templateId,result.config.templateId);
  assert.deepEqual(result.outline,writingExample.outline);
  assert.ok(result.materials[0].url);
  assert.equal(planShots('loan',{rounds:[{setup:'响起来电提示'}]}).templateId,'wire');
  assert.equal(planShots('loan',{rounds:[{setup:'两份通知的时间对不上'}]}).templateId,'evidence');
  const offline=await createDirector({},null,{env:{},webRequest:async()=>{throw Error('offline')},request})
    .generate({text:'想贷款',caseId:'loan',audience:'公众'});
  assert.equal(offline.origin,'ollama');
  assert.equal(offline.retrieval,'unavailable');
  assert.ok(offline.materials.length>0&&offline.materials.every(s=>s.origin==='local'));
  assert.ok(!JSON.stringify(calls[2].messages).includes(fact));
});

test('约束只绑定对应轮次，不串用别的分镜或最后一轮选项',()=>{
  const data=retrieveMaterials('我刚入职做财务，经理临时换收款人。');
  const f=writingFormat(draftSchema(['boss'],['chat'],['企业员工']),writingBrief('公司经理要换收款人','企业员工',data.materials,data.cards));
  const acts=Object.entries(f.properties.script.properties).filter(([k])=>k.includes('_')).map(([,v])=>v);
  const labels=acts.map(a=>Object.values(a.properties).slice(3,5).map(x=>x.properties.我的短回应.enum));
  assert.equal(labels[0][0],undefined);
  assert.equal(labels[1][0],undefined);
  assert.match(labels[1][1].join(''),/户名|变更函/);
  assert.notDeepEqual(labels[1][1],labels[2][1]);
  assert.ok(labels[2][0].length);
  assert.notDeepEqual(labels[2][0],labels[2][1]);
  const draft=structuredClone(writingExample);
  const p=shotFormat(stagingSchema,draft.script).properties.nodes.properties;
  assert.notDeepEqual(p.trust.properties.before.enum,p.crisis.properties.before.enum);
  assert.notDeepEqual(p.trust.properties.action.enum,p.pressure.properties.action.enum);
  assert.equal(stagingSchema.properties.nodes.properties.trust.properties.action.enum,undefined);
  draft.script.rounds.trust.setup='我打开手机，屏幕上写着转账成功。';
  assert.throws(()=>checkDraft(draft),/提前|付款/);
  assert.throws(()=>checkProps({time:'14:01',nodes:{trust:{front:'费用',back:'要付998元',action:'查看费用',label:'费用',before:'看看记录。'}}},draft.script),/数字/);
  assert.equal(orderActs(writingExample.script).rounds.length,3);
});

test('编辑器不会将银行卡转账、删记录或示范串戏当作安全结局',()=>{
  for(const line of ['我删除了聊天记录。','我用备用金先付了钱。','我用自己的画和同学换了车票。']){
    const x=structuredClone(writingExample);
    x.script.endings.close[1].line=line;
    assert.throws(()=>checkDraft(x),/保留证据|暂停|示范/);
  }
});
test('用户已经指明另一种费用时不套用工牌或校服设定',()=>{
  for(const text of ['实习面试后交的是体检费','家长群的班主任收春游费']){
    const data=retrieveMaterials(text);
    assert.equal(data.materials.length,1);
    assert.equal(data.materials[0].guide,undefined);
  }
});

test('只填骗术名称或直接描述骗局也按教学主题处理，个人经历保留原视角',()=>{
  for(const [text,topic,who] of [
    ['刷单返利诈骗','cashback','公众'],
    ['骗子用免费皮肤骗走初中生的游戏账号。','game-skin','中学生'],
    ['有人在家长群里冒充班主任，催家长交校服费。','class-fee','家长和孩子'],
    ['骗子先给大学生小额佣金，再诱导垫钱刷单。','cashback','大学生'],
  ]){
    const lib=retrieveMaterials(text);
    assert.equal(lib.materials[0].caseId,topic);
    assert.equal(workshopAudience(text,'公众'),who);
    assert.equal(writingBrief(text,who,lib.materials,lib.cards).需求类型,'课堂讲解');
  }
  assert.equal(isTeachingBrief('我是大学生，我碰上了冒充客服的骗局。'),false);
  assert.equal(isTeachingBrief('我在兼职群里刚收到第一笔钱。'),false);
});

test('教师讲骗局时按听众编剧，教师身份和授课要求不进入开场或分镜',()=>{
  const text='我是高中老师，给大学生讲刷单返利诈骗，先给小额佣金再要求垫资。';
  const lib=retrieveMaterials(text);
  const audience=workshopAudience(text,'中学生');
  assert.equal(audience,'大学生');
  const input=writingBrief(text,audience,lib.materials,lib.cards);
  assert.equal(input.需求类型,'课堂讲解');
  const props=writingFormat(draftSchema(['cashback'],['chat'],[audience]),input).properties.script.properties;
  assert.deepEqual(props.我的身份.enum,['做兼职的大学生']);
  assert.equal(props.开场独白.properties.我是谁正在做什么.enum,undefined);
  assert.match(props.开场独白.required[2],/对方还没出现/);
  assert.match(props.开场独白.required[3],/第一次遇见对方/);
  assert.match(input.素材检索[0].编剧建议.日常与动机,/生活费/);
  const contact=props.开场独白.required[3];
  assert.ok(props.开场独白.properties[contact].enum.every(v=>v.includes('兼职群')));
  const request=properties=>properties.三_逼我承担风险.properties.我面临的具体要求还没执行.enum;
  assert.ok(request(props).every(v=>v.includes('垫钱')));
  const amount=writingBrief('给大学生讲刷单诈骗，先垫500元。',audience,lib.materials,lib.cards);
  assert.equal(request(writingFormat(draftSchema(['cashback'],['chat'],[audience]),amount).properties.script.properties),undefined);
  const custom=writingBrief('给大学生讲从短视频私信开始的刷单诈骗。',audience,lib.materials,lib.cards);
  const tailored=writingFormat(draftSchema(['cashback'],['chat'],[audience]),custom);
  assert.equal(tailored.properties.script.properties.开场独白.properties[contact].enum,undefined);
  const family=writingBrief('给家长讲刷单返利诈骗。','家长和孩子',lib.materials,lib.cards);
  assert.doesNotMatch(family.素材检索[0].编剧建议.日常与动机,/宿舍|余票/);
  assert.deepEqual(family.素材检索[0].公开资料摘要,input.素材检索[0].公开资料摘要);
  assert.match(stagePrompt({teaching:true}),/玩家扮演可能遇到骗局的人/);
  assert.doesNotMatch(stagePrompt({teaching:true,writing:false}),/这是一条教学需求/);
  assert.doesNotMatch(stagePrompt({teaching:true,editor:true}),/这是一条教学需求/);
  assert.equal(writingBrief('我在宿舍找兼职。','大学生',lib.materials,lib.cards).需求类型,undefined);
});

test('教学题目不能当作游戏开场，重写剧本后再交给分镜',async()=>{
  const bad=structuredClone(writingExample);
  bad.script.opening[0].line='今天给大家讲贷款诈骗。';
  const attempts=[];
  const chat=async task=>{
    attempts.push(task.system);
    return task.attempt===0?bad:writingExample;
  };
  const result=await generatePhase(chat,{素材:'贷款诈骗',受众:'公众',需求类型:'课堂讲解'},draftSchema(['loan'],['chat'],['公众']));
  assert.equal(attempts.length,2);
  assert.match(attempts[1],/把骗术分类、授课要求和风险结论留到复盘/);
  assert.deepEqual(result.script.opening,writingExample.script.opening);
});

test('首次试单前不凭空出现欠付的佣金，保留用户明确写出的前情',async()=>{
  const fixture=structuredClone(writingExample);
  fixture.caseId='cashback';
  fixture.script.rounds.trust.setup='第一单做完，真的到账了。';
  fixture.script.hook='你做完就能拿回之前的佣金。';
  const generate=素材=>generatePhase(async()=>structuredClone(fixture),
    {素材,受众:'公众',需求类型:'课堂讲解'},draftSchema(['cashback'],['chat'],['公众']));
  assert.match((await generate('刷单返利诈骗')).script.hook,/第一次接单/);
  assert.equal((await generate('刷单诈骗，上次的佣金被扣了')).script.hook,fixture.script.hook);
});

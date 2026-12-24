import test from 'node:test';
import assert from 'node:assert/strict';
import { writingExample } from './draft-fixture.mjs';
import { initialWorkshop, workshopRequest, generationPlan, timeText } from '../src/workshop-input.mjs';
import { workshopActivity } from '../src/workshop-activity.mjs';
import { FORMATS } from '../src/micro.mjs';
import { openScene } from '../src/engine.mjs';
import { storyEdition } from '../src/story-edition.mjs';
import { playDrama } from '../src/drama.mjs';
import { createStudio } from '../server/studio.mjs';
import { checkDraft, finishScriptLines } from '../server/screenwriter.mjs';
import { writingFormat, shotFormat } from '../server/writing-format.mjs';
import { retrieveMaterials, writingBrief } from '../server/materials.mjs';
import { draftSchema, stagingSchema } from '../src/drama.mjs';

function makeStudio(){
  const calls=[];
  const request=async(url,opts)=>{
    const call=JSON.parse(opts.body);
    calls.push(call);
    const node={kind:'paper',label:'凭据',front:'原件',back:'按原件核对',action:'查看内容',before:'我停下来。',first:'check'};
    const output=call.format.properties.script ? writingExample :
      {art:'desk',time:'10:30',nodes:{trust:node,pressure:node,crisis:node}};
    return Response.json({message:{content:JSON.stringify(output)}});
  };
  const store={state:{},save(){}};
  return {studio:createStudio(store,'.',{env:{COMFYUI_DISABLED:'1',WORKSHOP_WEB_DISABLED:'1'},request}),calls};
}

test('一句话、参考案卡与指定玩法独立可选，取消后回到原文推断',()=>{
  const start=initialWorkshop(new URLSearchParams(),null);
  const form={...start,prompt:'给大学生讲刷单返利诈骗'};
  const single=workshopRequest(form);
  assert.equal(single.audience,'大学生');
  assert.ok(!('caseId' in single || 'templateId' in single));
  const plus={...form,caseId:'airline',templateId:'evidence',audience:'企业员工'};
  assert.equal(workshopRequest(plus).text,single.text);
  assert.equal(workshopRequest(plus).audience,'企业员工');
  assert.deepEqual(workshopRequest({...plus,caseId:'',templateId:'',audience:''}),single);
  const card=workshopRequest(initialWorkshop(new URLSearchParams('case=loan&template=wire')));
  assert.equal(card.text,'');
  assert.equal(card.caseId,'loan');
  assert.equal(card.templateId,'wire');
  assert.equal(timeText(67),'1 分 7 秒');
});

test('一句话优先。冲突案卡只借用叙事结构，不改变检索、角色与剧情主题',async()=>{
  const {studio,calls}=makeStudio();
  const text='开店缺钱想贷款，收到一笔陌生转账。';
  const result=await studio.generate({text,caseId:'airline',templateId:'roles',audience:'公众'});
  assert.equal(result.origin,'ollama');
  assert.equal(result.config.caseId,'loan');
  assert.equal(result.config.templateId,'roles');
  const brief=calls[0].messages.at(-1).content;
  assert.ok(brief.includes(text.normalize('NFKC')));
  assert.match(brief,/叙事参考/);
  assert.match(brief,/贷款/);
  assert.doesNotMatch(brief,/航班|机票|退改签|线索圆桌|分镜偏好|案卡提纲/);
  assert.doesNotMatch(JSON.stringify(calls[1].messages),/机票|航班/);
  assert.equal(calls[0].format.properties.templateId,undefined);
  assert.equal(JSON.parse(calls[1].messages.at(-1).content).templateId,'roles');
});

test('只选案卡按案卡提纲编剧。不选案卡也能设置玩法、场景、互动方式和活动时长',async()=>{
  const {studio,calls}=makeStudio();
  const result=await studio.generate({caseId:'loan',audience:'公众'});
  assert.equal(result.origin,'ollama');
  assert.match(calls[0].messages.at(-1).content,/案卡提纲/);
  const manual=await studio.generate({text:'开店缺钱想贷款，收到一笔陌生转账。',templateId:'evidence',
    sceneId:'home',modeId:'group',duration:10,audience:'公众'});
  assert.equal(manual.origin,'ollama');
  for(const [k,v] of Object.entries({templateId:'evidence',sceneId:'home',modeId:'group',duration:10,audience:'公众'}))
    assert.equal(manual.config[k],v);
});

test('八种交互复用同一份游戏，八条路径、三种结局与所有台词都不变，修改故事后不能沿用发布状态',async()=>{
  const {studio,calls}=makeStudio();
  const request={text:'开店缺钱想贷款，收到一笔陌生转账。',audience:'公众',templateId:'chat'};
  const {config}=await studio.generate(request);
  assert.ok(config.story?.drama);
  assert.equal(generationPlan(request,request,config).kind,'play');
  for(const field of ['text','caseId','audience'])
    assert.equal(generationPlan({...request,[field]:'新内容'},request,config).kind,'new');
  const paths=['AAA','AAB','ABA','ABB','BAA','BAB','BBA','BBB'];
  const route={query:new URLSearchParams()};
  const baseline=storyEdition(openScene(config),route,true).book;
  for(const {id} of FORMATS){
    const plan=generationPlan({...request,templateId:id,modeId:'present'},request,config);
    assert.equal(plan.kind,'reuse');
    const next=await studio.generate(plan.body);
    assert.equal(next.config.templateId,id);
    assert.equal(next.config.modeId,'present');
    assert.deepEqual(next.config.story,config.story);
    assert.ok(studio.trusted(next.config));
    const game=storyEdition(openScene(next.config),route,true);
    const activity=workshopActivity(game,game.book);
    assert.equal(activity.action,id);
    assert.equal(activity.activityScene.clues[2].detail,baseline.beats[2].setup);
    const endings=new Set();
    for(const path of paths){
      const run=playDrama(game.book,path);
      assert.deepEqual(run,playDrama(baseline,path));
      endings.add(run.outcome.key);
    }
    assert.equal(endings.size,3);
  }
  assert.equal(calls.length,2);
  const altered=await studio.generate({reuse:{...config,title:'未审核的修改'},templateId:'roles'});
  assert.equal(studio.trusted(altered.config),false);
});

test('拒绝示范样本的摊位对白串入用户剧情',()=>{
  const draft=structuredClone(writingExample);
  draft.script.rounds.trust.check.label='问归哪个社团';
  assert.throws(()=>checkDraft(draft),/示范/);
});

test('高难度演练中用户指定的变更函两条路径都能看到，不把回电号码的来源挪到别处',()=>{
  function schema(fact){
    const text='给财务新人讲高难度的冒充领导诈骗，群里的供应商更换收款账户，'+fact;
    const {materials,cards}=retrieveMaterials(text);
    const input=writingBrief(text,'企业员工',materials,cards);
    return writingFormat(draftSchema(['boss'],['chat'],['企业员工']),input).properties.script.properties;
  }
  const props=schema('发来盖章的变更函，核实电话也写在这份函上。');
  const shared=props.二_出现矛盾.properties.我发现的新矛盾.enum;
  assert.ok(shared.every(t=>t.includes('盖了章的变更函')&&t.includes('收款账户')));
  const final=props.三_逼我承担风险.properties;
  assert.ok(final.我面临的具体要求还没执行.enum.every(t=>t.includes('变更函')&&t.includes('原合同')));
  assert.ok(final.我考虑照办但手还没按下去.properties.我的短回应.enum.every(t=>t.includes('函上')));
  const draft=structuredClone(writingExample.script);
  draft.rounds.pressure.setup=shared[0];
  assert.deepEqual(shotFormat(stagingSchema,draft).properties.nodes.properties.pressure.properties.front.enum,['变更函']);
  const beats=['原合同上写着金额和交货日',shared[0],final.我面临的具体要求还没执行.enum[0]]
    .map(setup=>({setup,prop:{front:'文件'}}));
  const {activityScene}=workshopActivity({template:{id:'evidence'},scene:{}},{beats,script:draft});
  assert.deepEqual(activityScene.headings,['原合同记录','群里的变更函']);
  assert.deepEqual(activityScene.fields.filter(([,a,b])=>a!==b).map(([key])=>key),['收款','回电']);
  const without=schema('没有变更函，只留了回电号码。');
  assert.ok(without.二_出现矛盾.properties.我发现的新矛盾.enum.every(t=>!t.includes('变更函')));
});

test('生成字段达到上限时保留完整句子，未写完的长句交回重写',()=>{
  const script=structuredClone(writingExample.script);
  const sentence='我在公司财务部处理一笔常规货款。合同已经签好，交货日期是下周三。';
  script.opening[0].line=sentence+'今天正好收到供应商的催';
  script.rounds.trust.firm='他提供的信息和我手头的一致，说明他可能真的知情。但我不';
  finishScriptLines(script);
  assert.equal(script.opening[0].line,sentence);
  assert.equal(script.rounds.trust.firm,'他提供的信息和我手头的一致，说明他可能真的知情。');
  script.rounds.trust.firm='他提供的信息和我手头的一致，说明他可能知道之前的事但我不';
  assert.throws(()=>finishScriptLines(script),/未写完/);
});

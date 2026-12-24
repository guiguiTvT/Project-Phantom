import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { CASES, EXAMPLE_CONFIG } from '../src/data.mjs';
import { openScene, cleanConfig } from '../src/engine.mjs';
import { ORDER, TIERS, FORMATS, newProfile, reward, unlockedTier, defaultFormat } from '../src/micro.mjs';
import { openStore } from '../server/api.mjs';
import { createAlerts, channels, parseArticle, parseList } from '../server/alerts.mjs';
import { writingExample } from './draft-fixture.mjs';
import { createDirector } from '../server/director.mjs';
import { createArt } from '../server/illustrate.mjs';
import { seedAlerts,seedScenes } from '../src/seeds.mjs';
import { createStudio } from '../server/studio.mjs';

const scratch=()=>openStore(join(mkdtempSync(join(tmpdir(),'fraud-micro-')),'studio.json'));
const scene=caseId=>openScene({caseId,templateId:defaultFormat(caseId)});
const story={intro:'你刚在社区讲座坐下，讲师拿来一个礼盒。',sender:'讲座助理',line:'今天才有优惠。',
  clue1:'没有说明产品成分',clue2:'只给今天优惠',followUp:'名额不等人。',caption:'疗效承诺',comparison:'当场付清',warning:'要求交定金',mistake:'定金可能无法退回。',venue:'社区'};
const structured=(overrides={})=>async (url,options)=>{
  assert.ok(url.endsWith('/api/chat'));
  const body=JSON.parse(options.body);
  assert.equal(body.think,false);
  assert.equal(body.format.additionalProperties,false);
  assert.equal(body.format.type,'object');
  if(body.format.properties.script){
    const draft=structuredClone(writingExample);
    Object.assign(draft,{caseId:'health',templateId:overrides.templateId||'clues',audience:'老年人'});
    draft.script.hook=overrides.line||story.line;
    return Response.json({message:{content:JSON.stringify(draft)}});
  }
  if(body.format.properties.nodes){
    const node={kind:'paper',label:'礼盒',front:'正面',back:'背面',before:'礼盒上还有一行字。',first:'yield',action:'翻看礼盒'};
    const data={art:'hall',time:'10:00',nodes:{trust:node,pressure:{...node,first:'check',label:'回执'},crisis:{...node,label:'收据'}}};
    return Response.json({message:{content:JSON.stringify(data)}});
  }
  return Response.json({message:{content:JSON.stringify({
    caseId:'health',templateId:'clues',audience:'老年人',...story,...overrides,
  })}});
};

test('四个段位覆盖全部案卡，每种玩法都有可完成的 3 步及逐步复盘',()=>{
  assert.equal(TIERS.length,4);
  assert.deepEqual(TIERS.map(t=>t.ids.length),[9,9,9,9]);
  assert.deepEqual([...ORDER].sort(),CASES.map(card=>card.id).sort());
  for (const id of ORDER) for (const format of FORMATS) {
    const game=openScene({caseId:id,templateId:format.id});
    assert.equal(game.template.id,format.id);
    assert.equal(game.rounds.length,3);
    assert.equal(game.rounds[0].action,format.id);
    assert.equal(new Set(game.rounds.map(round=>round.action)).size,3);
    assert.ok(game.rounds.some(round=>round.action==='verify'));
    assert.ok(game.rounds.every(step=>step.context && step.explanation && !step.choices));
    assert.ok(game.scene.errors.every(error=>error.consequence && error.fix && error.action));
    assert.equal(game.scene.marks.filter(m=>m.risk).length,2);
    assert.notEqual(game.scene.channel,game.scene.sender);
    assert.notEqual(game.scene.compare,game.scene.baseline);
    for(const a of game.scene.marks)for(const b of game.scene.marks)if(a!==b) {
      assert.ok(Math.hypot(a.pos[0]-b.pos[0],a.pos[1]-b.pos[1])>15,id);
    }
  }
  assert.ok(openScene(EXAMPLE_CONFIG).scene);
  assert.throws(()=>openScene({caseId:'health',templateId:'evidence',story:{...story,comparison:'先咨询医生'}}),/情景/);
});

test('精选公开预警有专门的情景、风险点与原始出处',()=>{
  for(const item of seedAlerts) {
    const game=openScene({caseId:item.caseId,...seedScenes[item.id]});
    assert.ok(new URL(item.url).hostname.endsWith('.gov.cn'));
    assert.equal(game.rounds[0].context,seedScenes[item.id].story.intro);
    assert.equal(game.scene.request,seedScenes[item.id].story.comparison);
  }
});

test('原步骤重试保留最佳星级，纠正后消除对应错项，集齐九关晋级',()=>{
  const game=scene('game-skin');
  const missed={...game.scene.errors[1],image:'thumb',step:1};
  const first=reward(newProfile(),game,[missed],'run');
  assert.equal(first.stars,2);assert.equal(first.profile.errors[0].image,'thumb');
  assert.equal(first.profile.best['game-skin'],2);
  const fixed=reward(first.profile,game,[],'run');
  assert.equal(fixed.profile.history.length,1);assert.equal(fixed.profile.errors.length,0);
  assert.equal(fixed.profile.best['game-skin'],3);
  assert.equal(reward(fixed.profile,game,[],'next').medals.length,0);
  let profile=fixed.profile;
  for(const id of ORDER.slice(1,9)) profile=reward(profile,scene(id),[],id).profile;
  assert.equal(unlockedTier(profile),1);assert.equal(Object.keys(profile.best).length,9);
  assert.ok(profile.badges.includes('火眼金睛'));
  const two=reward(reward(newProfile(),scene('refund'),[],'a').profile,scene('boss'),[],'b');
  assert.ok(two.medals.some(m=>m.endsWith('达人')));
});

test('一句话编排验证模型输出，编辑后重审，失联和不安全内容回退案卡',async()=>{
  const store=scratch();
  const engine=createStudio(store,store.directory,{request:structured(),webRequest:null,env:{}});
  const input={text:'为社区老人设计保健品骗局找茬游戏'};
  const result=await engine.generate(input);
  assert.equal(result.origin,'ollama');
  assert.equal(openScene(result.config).scene.line,story.line);
  assert.equal(result.config.story.mistake,scene('health').scene.errors[0].consequence);
  assert.ok(engine.trusted(result.config));
  assert.equal(engine.trusted({...result.config,title:'我改了标题'}),false);
  assert.equal(engine.trusted({...result.config,story:{...story,line:'替换内容'}}),false);
  assert.throws(()=>cleanConfig({...result.config,story:{...story,line:'www.xyz.cn'}}),/移除/);
  assert.equal(JSON.stringify(result.config).includes('为社区老人设计'),false);
  for(const request of [structured({line:'https://example.invalid'}),structured({templateId:'quiz'}),async()=>{throw Error('offline');}]) {
    const fallback=await createDirector(store,null,{request,webRequest:null,env:{}}).generate(input);
    assert.equal(fallback.origin,'library');
    assert.equal(fallback.config.caseId,'health');
    assert.equal(fallback.config.audience,'老年人');
    assert.ok(openScene(fallback.config).scene);
  }
  const locked=createDirector(store,null,{env:{OLLAMA_DISABLED:'1'}});
  const headline=await locked.generate({text:'老人沉迷理财被骗\n他在听保健品养生讲座时受骗，接到民警来电。'},true);
  assert.equal(headline.config.caseId,'invest');
  const unknown=await locked.generate({text:'上门劝阻诈骗风险\n旅游风景区民警通过视频电话核查银行卡出借风险。'},true);
  assert.equal(unknown.matched,false);
});

test('只采集正式栏目，基于地址与正文去重，已知低风险发布，新变体待核对',async()=>{
  const store=scratch();
  const source=channels[0];
  const list=[
    '<a href="./202501/t20250101_111.html">保健品诈骗提醒</a>',
    '<a href="./202501/t20250101_112.html">保健品诈骗提醒（转发）</a>',
    '<a href="./202501/t20250102_113.html">新型保健品诈骗警示</a>',
    '<a href="https://invalid.example/202501/t20250102_115.html">虚假投资诈骗</a>',
    '<a href="./202501/t20250102_116.html">开展反诈宣传活动</a>',
  ].join('');
  const report='<div class="trs_editor_view TRS_UEDITOR"><p>保健品诈骗案件，推销人员声称一种普通食品可以包治多种疾病，却又催促参加讲座的老人立刻付款。警方提醒居民核实产品信息。</p></div>';
  assert.equal(parseList(list,source).length,3);
  assert.ok(parseArticle(report).includes('核实产品'));
  const director=createDirector(store,null,{request:structured({summary:'讲座上有人声称产品能治病。',evidence:'保健品诈骗案件',redFlag:'催促交钱',advice:'先咨询正规医疗机构',relevant:true,newVariant:false}),env:{}});
  const feed=createAlerts(store,director,{sources:[source],request:async url=>new Response(url===source.url?list:url.includes('_113')?report.replace('推销人员','现场人员'):report)});
  const result=await feed.refresh();
  assert.equal(result.added,2);
  assert.equal(feed.pending().length,1);
  assert.equal(feed.items().items.filter(x=>x.gameId).length,1);
  const entry=feed.pending()[0];
  feed.review(entry.id,{action:'approve',caseId:'health'});
  assert.equal(store.state.games[entry.gameId].source.url,entry.url);
  assert.equal(feed.pending().length,0);
  await feed.refresh();
  assert.equal(store.state.alerts.length,2);
  assert.equal(feed.items().items.filter(x=>x.gameId).length,2);
});

test('异步精绘去重、提交工作流、等待结果并仅按任务编号提供缓存图片',async()=>{
  const store=scratch();
  const png=Buffer.from('89504e470d0a1a0a11223344','hex');
  const paths=[];
  const art=createArt(store,store.directory,{env:{},request:async (url,options)=>{
    paths.push(new URL(url).pathname);
    if(url.includes('/object_info/'))return Response.json({CheckpointLoaderSimple:{input:{required:{ckpt_name:[['sdxl.safetensors']]}}}});
    if(url.endsWith('/prompt')) {
      const workflow=JSON.parse(options.body).prompt;
      assert.equal(workflow['7'].class_type,'SaveImage');
      assert.match(workflow['3'].inputs.text,/supermarket/);
      return Response.json({prompt_id:'unique'});
    }
    if(url.includes('/history/'))return Response.json({unique:{outputs:{7:{images:[{filename:'scene.png'}]}}}});
    return new Response(png);
  }});
  const id=art.enqueue('超市','refund');
  assert.equal(art.enqueue('超市','refund'),id);
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(art.status(id),'working');
  await art.tick();assert.equal(art.status(id),'ready');assert.deepEqual(art.read(id),png);
  assert.equal(art.read('../studio.json'),null);
  assert.equal(paths.filter(path=>path==='/prompt').length,1);
});

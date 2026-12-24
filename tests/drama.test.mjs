import test from 'node:test';
import assert from 'node:assert/strict';
import { flowAlert } from '../src/flow-alert.mjs';
import { unfold } from '../src/story-core.mjs';
import { storyEdition } from '../src/story-edition.mjs';
import { cleanConfig, openScene } from '../src/engine.mjs';
import { newProfile, reward } from '../src/micro.mjs';
import { createDirector, configHash } from '../server/director.mjs';
import { WORKSHOP_SYSTEM } from '../server/prompts.mjs';
import { writingExample } from './draft-fixture.mjs';

const routes=['AAA','AAB','ABA','ABB','BAA','BAB','BBA','BBB'];
const read=(book,route)=>unfold(book,[...route]);
const node=(type,label,first='yield')=>({kind:type,label,first,front:'今天的记录',back:'刚才的消息',action:'翻开看看',before:'我把手机拿起来。'});
const directions=()=>({art:'office',time:'18:06',nodes:{
  trust:node('paper','照片'),pressure:node('cash','进账','check'),crisis:node('match','小票'),
}});
const input={text:'我开小店想贷款，收到一笔陌生转账。联系方式 13812345678 https://demo.invalid/',
  caseId:'loan',templateId:'chat',audience:'公众',sceneId:'media',modeId:'solo',duration:5};
const mock=(fn,calls=[])=>createDirector({},null,{env:{},webRequest:null,request:async(url,opts)=>{
  const body=JSON.parse(opts.body);
  calls.push(body);
  const isDraft=!!body.format.properties.script;
  const content=fn?fn(isDraft,body):isDraft?writingExample:directions();
  return Response.json({message:{content:JSON.stringify(content)}});
}});
function exercise(book){
  const outcomes=new Set();
  for(const route of routes){
    const path=read(book,route);
    assert.ok(path.complete);
    assert.equal(path.records.length,3);
    const {frames,outcome}=path;
    assert.ok(frames.at(-1).last);
    assert.equal(frames.at(-1).action,'收下战报');
    assert.equal(frames.filter(f=>f.choice).length,3);
    assert.equal(frames.filter(f=>f.before).length,3);
    outcomes.add(outcome.key);
    assert.equal(frames.at(-1).pressure,outcome.pressure);
    assert.equal(frames.at(-1).agency,outcome.initiative);
    for(const [idx,f] of frames.entries()){
      assert.ok(f.pressure>=0&&f.pressure<=4&&f.agency>=0&&f.agency<=4);
      if(idx){
        assert.equal(f.delta.pressure,f.pressure-frames[idx-1].pressure);
        assert.equal(f.delta.initiative,f.agency-frames[idx-1].agency);
      }
      if(!f.choice){assert.ok(f.action&&!f.options);continue;}
      assert.equal(f.options.length,2);
      const next=frames[idx+1];
      assert.ok(next.aside&&next.line&&next.mood);
      assert.ok(next.delta.pressure||next.delta.initiative);
      assert.ok(frames[idx-1].delta.pressure||frames[idx-1].delta.initiative);
      assert.ok(!read(book,route.slice(0,f.choice-1)).complete);
      assert.deepEqual(read(book,route.slice(0,f.choice-1)).frames,frames.slice(0,idx+1));
    }
  }
  assert.deepEqual([...outcomes].sort(),['clear','close','lost']);
}
test('多了两万 · 四句日常、三轮交涉、八条完整路径，压力改变下一句和相同末选项的结局',()=>{
  exercise(flowAlert);
  const script=read(flowAlert,'BAB').frames;
  const opening=script.slice(1,5).map(f=>f.line).join('');
  assert.match(opening,/小夏.+室友.+印花店.+八千.+七点.+商户群.+周哥/);
  const lost=read(flowAlert,'ABA'),near=read(flowAlert,'BAA'),clear=read(flowAlert,'BAB');
  assert.equal(lost.outcome.key,'lost');
  assert.equal(near.outcome.key,'close');
  assert.equal(clear.outcome.key,'clear');
  assert.equal(read(flowAlert,'ABB').outcome.key,'close');
  assert.notEqual(lost.frames.filter(f=>f.mood).at(-1).aside,near.frames.filter(f=>f.mood).at(-1).aside);
  assert.equal(lost.issues.length,3);
  assert.equal(clear.issues.length,0);
  const game={...openScene({caseId:'loan',templateId:'chat'}),book:flowAlert,episode:flowAlert};
  const miss=reward(newProfile(),game,lost.issues,'a');
  assert.ok(!('earned' in miss));
  assert.equal(miss.stars,0);
  assert.ok(!miss.medals.includes('初次识破'));
  assert.equal(reward(miss.profile,game,clear.issues,'a').stars,3);
});

test('工坊两阶段 · 先完成剧本，再把无原始个人信息的定稿传给分镜器，编辑、分享、重开不丢台词',async()=>{
  const calls=[];
  const result=await mock((first)=>{
    if(!first)return directions();
    const draft=structuredClone(writingExample);
    draft.script.opening[1].line='那只黄猫，连耳朵都画歪了。';
    return draft;
  },calls).generate(input);
  assert.equal(result.origin,'ollama');
  assert.equal(calls.length,2);
  for(const c of calls){
    assert.ok(c.messages[0].content.startsWith(WORKSHOP_SYSTEM));
    assert.equal(c.messages[0].role,'system');
    assert.doesNotMatch(JSON.stringify(c),/13812345678|demo\.invalid/);
    assert.equal(c.format.additionalProperties,false);
  }
  assert.ok(calls[0].format.properties.outline&&calls[0].format.properties.script);
  assert.ok(calls[1].format.properties.nodes);
  const payload=JSON.parse(calls[1].messages.at(-1).content);
  assert.equal(payload.script.opening[1].line,'那只黄猫，连耳朵都画歪了。');
  assert.deepEqual(payload.outline,writingExample.outline);
  assert.deepEqual(payload.script.rounds.pressure,writingExample.script.rounds.pressure);
  assert.ok(!payload.素材);
  const original=result.config;
  assert.ok(Buffer.byteLength(JSON.stringify(original))<20000);
  const saved=cleanConfig(JSON.parse(JSON.stringify(original)));
  assert.deepEqual(saved,original);
  const route={query:new URLSearchParams('from=templates')};
  const game=storyEdition(openScene(saved),route,'draft');
  exercise(game.book);
  const path=read(game.book,'BAB');
  assert.equal(path.frames[2].line,payload.script.opening[1].line);
  assert.ok(!path.frames.some(f=>f.kind==='board'));
  const modified={...saved,title:'自己的小店',edits:{1:'多出来的数我又看了一遍。'}};
  const copy=storyEdition(openScene(modified),route,'shared');
  assert.equal(copy.book.title,modified.title);
  assert.equal(copy.rounds[1].context,modified.edits[1]);
  assert.ok(read(copy.book,'AAA').frames.some(f=>f.line===modified.edits[1]));
  assert.notEqual(configHash(saved),configHash(modified));
  const altered=structuredClone(saved);
  altered.story.drama.script.rounds[0].firm='www.example.com';
  assert.throws(()=>cleanConfig(altered),/移除/);
  altered.story.drama.script.rounds[0].third={label:'额外选项'};
  assert.throws(()=>cleanConfig(altered),/字段/);
});

test('工坊两阶段 · 失败在本阶段重写，不跳过剧本，不发布残缺/危险的分镜',async()=>{
  for(const stage of ['script','nodes']){
    const calls=[];
    const result=await mock(first=>{
      if(first){
        const draft=structuredClone(writingExample);
        if(stage==='script')draft.script.opening.length=1;
        return draft;
      }
      const d=directions();
      d.nodes.pressure.before='https://unsafe.invalid/';
      return d;
    },calls).generate(input);
    assert.equal(result.origin,'library');
    assert.equal(result.unavailable,'validation');
    assert.equal(result.config.story,undefined);
    assert.equal(calls.filter(c=>c.format.properties.nodes).length,stage==='script'?0:2);
  }
});

test('印花店的每个结局都交代陈女士的钱，只有刷过卡的路径显示转出及冻结',()=>{
  for(const route of routes){
    const {frames,outcome}=read(flowAlert,route);
    const lost=outcome.key==='lost';
    const lines=frames.map(f=>f.line||'');
    assert.ok(frames.some(f=>f.kind==='photo'&&f.line.includes('黄猫')));
    assert.ok(lines.findIndex(s=>s.includes('布料店'))<lines.findIndex(s=>s.includes('周哥')));
    assert.deepEqual(frames.filter(f=>f.trail).map(f=>f.trail),[lost?'spent':'stopped']);
    assert.ok(lines.some(s=>s.includes('她昨天报了案')));
    assert.equal(lines.some(s=>s.includes('冻结')),lost);
    assert.ok(lines.some(s=>s.includes('八千')&&s.includes('也是')));
    assert.ok(lines.every(s=>(s.match(/。/gu)||[]).length<=1));
  }
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { ORDER, defaultFormat, reward, newProfile, restoreProfile } from '../src/micro.mjs';
import { chapters } from '../src/stories.mjs';
import { unfold } from '../src/story-core.mjs';
import { storyEdition } from '../src/story-edition.mjs';
import { story, recap, advance } from '../src/landing.mjs';
import { reviews, discussion } from '../src/case-reviews.mjs';
import { debrief, reviewFor, teachingReview } from '../src/review-model.mjs';
import { openScene } from '../src/engine.mjs';

const normal=id=>openScene({caseId:id,templateId:defaultFormat(id)});
const route=(from='map')=>({query:new URLSearchParams({from})});
function allPaths(book,answers=[]){
  const result=unfold(book,answers);
  if(result.complete)return [result];
  assert.equal(result.frames.at(-1).choice,answers.length+1);
  assert.ok(answers.length<6);
  return ['A','B'].flatMap(v=>allPaths(book,[...answers,v]));
}

test('图鉴、闯关和预警均有各自的案情、提醒、讲解卡和个人回看',()=>{
  const ids=[...ORDER,'wh-flow'];
  assert.deepEqual(Object.keys(reviews).sort(),[...ids].sort());
  assert.deepEqual(Object.keys(discussion).sort(),[...ids].sort());
  assert.equal(new Set(Object.values(reviews).flatMap(r=>r.moments.map(pair=>pair[1]))).size,ids.length*3);
  let runs=0;
  for(const id of ids){
    const base=id==='wh-flow'?{...normal('loan'),alert:id}:normal(id);
    const g=storyEdition(base,route('library'));
    const guide=teachingReview(g);
    assert.deepEqual(guide,teachingReview(storyEdition(base,route())));
    assert.ok(guide.audience&&guide.source.url);
    for(const group of [guide.flow,guide.steps,guide.topics,guide.flags]){
      assert.equal(group.length,3,id);
      assert.ok(group.every(t=>typeof t==='string'&&t.trim().length),id);
    }
    assert.deepEqual(guide.flow,reviews[id].moments.map(m=>m[1]));
    if(id==='police')continue;
    const book=id==='wh-flow'?g.book:chapters[id];
    for(const path of allPaths(book)){
      const v=debrief({game:g,report:{},...path});
      assert.equal(v.id,id);
      assert.ok(v.headline&&v.methods.length===3&&v.protection.length===3,id);
      const stopped=v.key==='close'&&!!path.records.at(-1).issue;
      assert.equal(v.highlights.length+v.risks.length,v.decisions.length+Number(stopped),id);
      if(stopped){
        assert.match(v.risks.at(-1).act,/^差点/);
        if(id==='wh-flow'){
          assert.match(v.headline,/没刷/);
          assert.doesNotMatch(JSON.stringify(v.decisions),/钱进了汽配店/);
          assert.match(v.highlights.at(-1).note,/没有被转到汽配店/);
        }
      }
      if(id==='wh-flow'&&v.key==='lost')assert.match(v.headline,/陈女士没收到退款/);
      for(const action of [...v.highlights,...v.risks]){
        assert.ok(action.act&&action.note,id);
        assert.doesNotMatch(action.act,/[？?]|怎么办/);
      }
      for(const [heading,body] of [...v.methods,...v.protection]){
        assert.ok(heading&&body,id);
        assert.doesNotMatch(heading,/[？?]|怎么办/);
      }
      assert.ok(v.methods.every(row=>row[2]?.length>10),id);
      assert.ok(v.quote&&v.title&&v.label,id);
      assert.deepEqual(v.actions,guide.steps,id);
      assert.deepEqual(v.decisions.map(d=>d.label),path.records.filter(r=>!r.personal).map(r=>r.label),id);
      for(const d of v.decisions){
        assert.ok(d.note&&d.retry.choice&&d.question,id);
        assert.equal(d.retry.choice,d.choice);
        const partial=unfold(book,path.frames.filter(f=>f.choice&&f.choice<d.choice)
          .map(f=>path.records[f.choice-1].label===f.options[0]?'A':'B'));
        assert.equal(partial.frames.at(-1).choice,d.choice,id);
      }
      runs++;
    }
  }
  assert.equal(runs,328);
});

test('落地之后按实际经过复盘，独自接听、止付和已付款各自有对应的选择',()=>{
  const game=storyEdition(normal('police'),route('library'));
  const guide=teachingReview(game);
  assert.match(guide.opening,/移民局/);
  assert.match(guide.flags[0],/移民局.*转接.*浦东公安/);
  assert.match(guide.topics.join(''),/王浩.*住酒店.*妈妈/);
  const outcomes=new Set();
  const visit=answers=>{
    const frames=story(answers);
    const frame=frames.at(-1);
    if(frame.choice){
      for(const key of ['A','B'])visit({...answers,[frame.choice]:key});
      return;
    }
    const landingRecap=recap(answers);
    const v=debrief({game,report:{landingRecap},frames,answers});
    outcomes.add(v.key);
    assert.equal(v.methods.length,13);
    assert.equal(v.protection.length,6);
    assert.match(v.methods.map(row=>row[0]).join(''),/伪造来电显示.*视频监视.*愧疚.*临时改价.*冒用检察官/);
    assert.ok(v.methods.every(row=>row[1]&&row[2]));
    assert.ok(v.highlights.some(h=>v.key==='lost'?h.act.includes('联系银行'):h.act.includes('独立回拨')));
    assert.equal(v.risks.length,v.decisions.filter(r=>r.risk).length);
    for(const [heading] of [...v.methods,...v.protection])assert.doesNotMatch(heading,/[？?]|怎么办/);
    assert.deepEqual(v.landing,landingRecap);
    assert.match(JSON.stringify(v.moments),/移民局.*订酒店.*自白书.*行动轨迹.*职业规划.*陈某某/);
    if(v.key==='lost')assert.match(v.quote,/三十万已经转出/);
    if(answers[5]==='B')assert.match(v.quote,/叫停/);
    assert.equal(v.correction?.choice||0,landingRecap.checkpoint);
    assert.deepEqual(v.decisions.map(d=>d.risk),Object.keys(answers).filter(k=>/^\d+$/.test(k))
      .map(k=>answers[k]===(k==='1'?'B':'A')));
    assert.match(v.decisions[0].note,/小满/);
    assert.match(v.decisions[3].note,/陈某某|值班室/);
    assert.equal(v.decisions.length,frames.filter(f=>f.choice).length);
    for(const d of v.decisions){
      const state=advance({answers,index:frames.length-1,frame},{retry:d.retry.choice});
      assert.equal(state.frame.choice,d.choice);
      assert.equal(state.frame.options[answers[d.choice]==='A'?0:1],d.label);
      assert.equal(state.answers[d.choice],undefined);
    }
  };
  visit({portfolio:'fox',city:'london'});
  assert.deepEqual([...outcomes].sort(),['clear','close','lost']);
});

test('生成剧和自定义试玩沿用用户写的剧本、受众和编辑，不串入同名预设关卡',()=>{
  const g=normal('police');
  const authored=storyEdition(g,route(),true);
  const game={...authored,config:{...authored.config,audience:'企业员工'}};
  assert.equal(teachingReview(game).audience,'企业员工');
  assert.equal(reviewFor(game).moments[0][1],game.scene.line);
  const book=storyEdition({...normal('loan'),alert:'wh-flow'},route('latest')).book;
  const edited={...game,book:{...book,beats:book.beats.map((r,i)=>i?r:{...r,setup:'刚改过的台词'})}};
  const guide=teachingReview(edited);
  assert.equal(guide.flow[0],'刚改过的台词');
  assert.doesNotMatch(JSON.stringify(guide),/王浩|三十万|职业规划|undefined/);
  assert.ok(guide.steps[1].includes(book.beats[1].check.label));
});

test('旧档案移除积分，保留历史、勋章、易错记录和已通关的最佳星级',()=>{
  const state={...newProfile(),best:{refund:3},badges:['初次识破'],streak:1,
    errors:[{caseId:'job',step:1}],history:[{id:'before',caseId:'refund',stars:3}]};
  const legacy={...state,points:100,history:[{...state.history[0],points:100}]};
  assert.deepEqual(restoreProfile(legacy),state);
  const result=reward(legacy,normal('refund'),[{step:1}],'again');
  assert.equal(result.profile.best.refund,3);
  assert.equal(result.profile.history.length,2);
  assert.deepEqual(result.profile.history[1],state.history[0]);
  assert.doesNotMatch(JSON.stringify(result),/"(points|earned|score)":/);
});

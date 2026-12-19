import test from 'node:test';
import assert from 'node:assert/strict';
import { ORDER, defaultFormat, FORMATS, reward, newProfile } from '../src/micro.mjs';
import { episodes } from '../src/episodes.mjs';
import { chapters } from '../src/stories.mjs';
import { unfold } from '../src/story-core.mjs';
import { storyEdition } from '../src/story-edition.mjs';
import { seedAlerts,seedScenes } from '../src/seeds.mjs';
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

test('36 个独立标题和勋章，地图与图鉴都直接打开相应故事',()=>{
  assert.deepEqual(Object.keys(episodes).sort(),[...ORDER].sort());
  for(const key of ['title','badge'])assert.equal(new Set(ORDER.map(id=>episodes[id][key])).size,36);
  for(const id of ORDER){
    for(const from of ['library','map','profile']){
      const g=storyEdition(normal(id),route(from));
      assert.equal(g.episode,episodes[id]);
      assert.equal(!!g.book,id!=='police');
      assert.ok(g.rounds.every(r=>r.instruction));
    }
  }
});

test('35 个故事的 320 条路径均能收尾，选择结果、道具、重试与积分一致',()=>{
  let total=0;
  for(const [id,book] of Object.entries(chapters)){
    const game=storyEdition(normal(id),route());
    const paths=allPaths(book);
    total+=paths.length;
    assert.ok(paths.length>=8,id);
    assert.equal(new Set(paths.map(({frames})=>frames.map(f=>f.line).join(' '))).size,paths.length,id);
    const good=paths.find(p=>!p.issues.length),bad=paths.find(p=>p.issues.length===2);
    assert.ok(good&&bad,id);
    const report=reward(newProfile(),game,bad.issues,'run');
    assert.equal(report.stars,1);
    const fixed=reward(report.profile,game,good.issues,'run');
    assert.equal(fixed.stars,3);
    assert.equal(fixed.profile.points,100);
    assert.ok(fixed.profile.badges.includes(book.badge));
    assert.equal(fixed.profile.errors.length,0);
    for(const {frames,issues} of paths){
      assert.ok(frames.length>=12,id);
      assert.equal(frames[0].kind,'cover');
      assert.ok(frames.at(-1).last&&!frames.at(-1).meters);
      assert.ok(frames.some(f=>f.art==='cut'),id);
      assert.ok(frames.filter(f=>f.kind&&f.kind!=='cover'&&f.kind!=='race').length>=2,id);
      assert.deepEqual(frames.filter(f=>f.choice).map(f=>f.choice),Array.from({length:frames.filter(f=>f.choice).length},(_,i)=>i+1));
      for(const f of frames){
        assert.ok(f.place&&f.time&&f.art&&f.action,id);
        if(!f.kind)assert.ok(f.who&&f.line,id);
        else if(!['cover','race'].includes(f.kind))assert.ok(f.front&&f.back&&f.label&&f.line,id);
        if(f.choice)assert.ok(f.options.length===2&&f.options.every(Boolean),id);
      }
      for(const issue of issues)assert.ok(issue.consequence&&issue.fix&&issue.step>=0&&issue.step<frames.filter(f=>f.choice).length);
    }
  }
  assert.equal(total,320);
});

test('预警保留各自的来源、案情和玩家进度键',()=>{
  for(const seed of seedAlerts){
    const game={...openScene({caseId:seed.caseId,...seedScenes[seed.id]}),alert:seed.id,source:seed};
    const current=storyEdition(game,route('latest'));
    assert.equal(current.source.url,seed.url);
    assert.equal(current.case.id,seed.caseId);
    assert.ok(current.episode);
    if(seed.id==='wh-flow'){
      assert.equal(allPaths(current.book).length,8);
      assert.match(current.book.lesson,/出借银行卡/);
    }
  }
});

test('八种玩法试玩保留相应操作，作者的标题、编辑和三步活动进入故事',()=>{
  for(const t of FORMATS){
    const source=openScene({caseId:t.demo,templateId:t.id});
    const demo=storyEdition(source,route('templates'));
    assert.ok(allPaths(demo.book).every(p=>p.frames.some(f=>f.kind==='board'&&f.action===t.id)));
    const game=openScene({caseId:t.demo,templateId:t.id,title:'我们的故事',edits:{0:'临时换了班',1:'再看一次',2:'最后的记录'}});
    const {book}=storyEdition(game,route(),true);
    assert.equal(book.title,'我们的故事');
    assert.equal(book.lead,'临时换了班');
    for(const {frames} of allPaths(book)){
      assert.deepEqual(frames.filter(f=>f.kind==='board').map(f=>f.action),game.rounds.map(r=>r.action));
      assert.ok(frames.some(f=>f.line==='再看一次'));
      assert.ok(frames.some(f=>f.line==='最后的记录'));
    }
  }
});

test('档案重玩记录区分同一案卡的主线、玩法示例和自建草稿',()=>{
  const original=normal('class-fee');
  for (const [from,authored,kind] of [['map',false,undefined],['templates',false,'demo'],['preview',true,'workshop']]){
    const game=storyEdition(original,route(from),authored);
    const run=reward(newProfile(),game,[],'id').profile.history[0];
    assert.equal(run.edition,kind);
    const replay=storyEdition({...openScene(run.config),edition:run.edition},route('profile'));
    assert.deepEqual(replay.book,game.book);
  }
});

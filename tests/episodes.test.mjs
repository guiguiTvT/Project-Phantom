import test from 'node:test';
import assert from 'node:assert/strict';
import { ORDER, defaultFormat, newProfile, reward } from '../src/micro.mjs';
import { swapTiles } from '../src/activities.mjs';
import { openScene } from '../src/engine.mjs';
import { dialAngles, makeFlight, makeFair, flyThrough, checkLines, checkClaims, incident, same, titleFor, inquiryFor, episodes } from '../src/episodes.mjs';

function combinations(length,judge) {
  let success=0;
  for(let mask=0;mask<2**length;mask++) {
    const bits=Array.from({length},(_,i)=>Boolean(mask&(1<<i)));
    if(judge(bits)==='ok')success++;
  }
  return success;
}
test('每场比赛均可完赛，授权不能全断或全通，只有一个解',()=>{
  for(let i=0;i<180;i++){
    const d=makeFlight(i);
    assert.deepEqual(d,makeFlight(i));
    const results=d.waves.reduce((s,w)=>flyThrough(s,w,w.lane),{tokens:[],hull:3,combo:0});
    assert.equal(results.hull,3);
    assert.equal(new Set(results.tokens).size,3);
    assert.ok(results.tokens.every(id=>d.keys.includes(id)));
    assert.equal(flyThrough(results,d.waves[0],d.waves[0].blocks[0]).hull,2);
    assert.equal(new Set(d.outlets).size,5);
    assert.ok(d.outlets.every((n,i)=>n!==i));
    assert.ok(d.alias!==d.mate&&d.alias!==d.pilot);
    assert.ok(d.lines.some(r=>r.id===d.alias&&r.name==='阿澈'&&!r.mine));
    assert.notEqual(checkLines(d,[]),'ok');
    assert.notEqual(checkLines(d,d.outlets),'ok');
    assert.equal(combinations(5,mask=>checkLines(d,mask.flatMap((cut,k)=>cut?[k]:[]))),1);
    assert.equal(checkLines(d,d.lines.flatMap((row,k)=>row.scope!=='涂装入库'||![d.pilot,d.mate].includes(row.id)?[k]:[])),'ok');
  }
});
test('每张奖券只有一个公示窗口和一种签收组合，退押与预付不可混同',()=>{
  for(let i=0;i<180;i++){
    const d=makeFair(i);
    assert.notEqual(d.booth,d.agent);
    assert.equal(new Set(d.drum).size,8);
    assert.notEqual(d.drum[0],d.booth);
    assert.ok(d.schedule.every(row=>d.drum.includes(row.booth)));
    const row=d.schedule.filter(r=>same(r.badges,d.badges));
    assert.equal(row.length,1);
    assert.equal(row[0].booth,d.booth);
    assert.equal(row[0].gift,d.gift);
    assert.equal(new Set(d.schedule.map(r=>r.booth)).size,3);
    assert.equal(combinations(6,mask=>checkClaims(d,mask)),1);
    const stamps=d.claims.map(c=>c.ticket===d.ticket&&c.booth===d.booth&&c.to==='我');
    assert.equal(checkClaims(d,stamps),'ok');
    assert.equal(checkClaims(d,Array(6).fill(false)),'lost');
    assert.equal(checkClaims(d,Array(6).fill(true)),'fee');
  }
});
test('关卡使用剧情名，通讯簿只有一个独立来源',()=>{
  for(const id of ORDER) {
    assert.ok(titleFor(id));
    const game=openScene({caseId:id,templateId:defaultFormat(id)});
    const d=inquiryFor(game.scene,id);
    assert.equal(d.records.filter(r=>r.original).length,1);
    assert.equal(new Set(d.records.map(r=>r.icons.join())).size,4);
  }
});
test('剧情重试保留战绩，不重复加分，完成后清除错误',()=>{
  for(const id of Object.keys(episodes)){
    const game={...openScene({caseId:id,templateId:defaultFormat(id)}),episode:episodes[id],keepsake:true};
    const initial=reward(newProfile(),game,[incident('ticket',1),incident('fee',2)],'test');
    assert.equal(initial.stars,1);
    assert.equal(initial.profile.errors.length,2);
    assert.ok(initial.profile.history[0].episode);
    const fixed=reward(initial.profile,game,[],'test');
    assert.equal(fixed.stars,3);
    assert.equal(fixed.profile.best[game.case.id],3);
    assert.equal(fixed.profile.history.length,1);
    assert.ok(fixed.profile.badges.includes(game.episode.badge));
    assert.equal(fixed.profile.errors.length,0);
  }
});

test('无提示拼图允许移开正好放对的碎片，不泄露正确位置',()=>{
  const tiles=[0,2,1,3];
  assert.deepEqual(swapTiles(tiles,0,3,false),[3,2,1,0]);
  assert.deepEqual(tiles,[0,2,1,3]);
});

test('复原影像的三圈各自错位，重试时保留相同的布局',()=>{
  for(let i=0;i<180;i++){
    const a=dialAngles(i);
    assert.deepEqual(a,dialAngles(i));
    assert.equal(new Set(a).size,3);
    assert.ok(a.every(n=>n>0&&n<6));
  }
});

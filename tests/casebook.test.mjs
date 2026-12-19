import test from 'node:test';
import assert from 'node:assert/strict';
import {ORDER} from '../src/micro.mjs';
import {notes} from '../src/case-notes.mjs';
import {roles} from '../src/story-roles.mjs';
import {chapters} from '../src/stories.mjs';
import {flowAlert} from '../src/chapters-gold.mjs';
import {unfold} from '../src/story-core.mjs';

const ids=[...ORDER,'wh-flow'];
test('主线和流水预警各有角色、独立原案、改编说明和两条可追溯的公开资料',()=>{
  for(const data of [notes,roles]) assert.deepEqual(Object.keys(data).sort(),[...ids].sort());
  const seen=new Set();
  for(const id of ids){
    const {fact,adapt,refs}=notes[id];
    assert.ok(roles[id]&&fact.length>=30&&adapt.length>=25,id);
    assert.equal(new Set(refs.map(r=>r.url)).size,2,id);
    for(const {label,url} of refs){
      const link=new URL(url);
      assert.ok(label&&['http:','https:'].includes(link.protocol)&&/\.(gov|edu)\.cn$/.test(link.hostname),id);
    }
    assert.ok(!seen.has(fact),id);
    seen.add(fact);
  }
});

test('每条分支都能在揭开道具后才读到发现，重玩只保留本次一路的经历',()=>{
  for(const [id,b] of Object.entries({...chapters,'wh-flow':flowAlert})){
    function walk(keys){
      const path=unfold(b,keys);
      if(!path.complete){
        const index=path.frames.length-1;
        assert.equal(path.frames[index].choice,keys.length+1,id);
        for(const k of ['A','B']){
          const selected=[...keys,k];
          const next=unfold(b,selected);
          assert.deepEqual(next.frames.slice(0,index+1),path.frames,id);
          assert.equal(next.records.at(-1).label,path.frames.at(-1).options[k==='A'?0:1],id);
          walk(selected);
        }
        return;
      }
      const discoveries=path.frames.filter(f=>f.before);
      assert.ok(discoveries.length>0,id);
      assert.ok(discoveries.every(f=>f.front&&f.back&&f.action&&f.line!==f.before),id);
      assert.ok(path.frames.every(f=>!f.line||typeof f.line==='string'),id);
      assert.ok(path.frames.at(-1).last,id);
    }
    walk([]);
  }
});

test('关键因果保留在不同题材中，提前核对不会凭空变成已付款',()=>{
  const transcript=(id,keys)=>unfold(chapters[id],[...keys]).frames.map(f=>f.line).join(' ');
  assert.match(transcript('game-skin','BBAB'),/风险.+奶奶.+没托他代领.+没发过私信/s);
  assert.match(transcript('health','ABB'),/下台阶.+搭一下脉.+夹子/s);
  assert.match(transcript('refund','BAB'),/备用金.+还款日期.+没退过钱/s);
  assert.doesNotMatch(transcript('cashback','BBB'),/三十元垫款|刚才顺序点错|补齐三百/);
  assert.doesNotMatch(transcript('share-screen','ABB'),/他怎么知道阿池/);
});

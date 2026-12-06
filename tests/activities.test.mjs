import test from 'node:test';
import assert from 'node:assert/strict';
import { openScene,cleanConfig } from '../src/engine.mjs';
import { ORDER,defaultFormat,FORMATS,inferFormat,newProfile,reward } from '../src/micro.mjs';
import { puzzleFor, swapTiles, statements, tieEnds, unmatchedLine, privacySheet, inspectCopy, wireFor, traceWire, turnTile, N,E,S,W } from '../src/activities.mjs';
import { existsSync } from 'node:fs';

test('八种玩法均有闯关入口、插图、独立讲解和可重复打开的配置',()=>{
  assert.equal(FORMATS.length,8);
  assert.deepEqual(new Set(ORDER.map(defaultFormat)),new Set(FORMATS.map(f=>f.id)));
  assert.equal(new Set(FORMATS.map(f=>f.cover||f.id)).size,8);
  for (const format of FORMATS) {
    const config={caseId:format.demo,templateId:format.id,version:2};
    const game=openScene(cleanConfig(config));
    assert.equal(game.template.id,format.id);
    assert.ok(existsSync(new URL('../public/art/templates/'+(format.cover||format.id)+'.webp',import.meta.url)));
    assert.ok(game.template.detail && game.rounds.every(r=>r.context && r.explanation));
    assert.equal(reward(newProfile(),game,[],'full').medals.length,2);
  }
  assert.throws(()=>cleanConfig({caseId:'job',templateId:'__proto__',version:2}));
  for(const [text,id] of [['游戏充值诈骗证据拼图','puzzle'],['领导转账线索圆桌','roles'],['防范泄露个人信息，给截图打码','privacy'],['冒充亲友安全接线','wire']]) {
    assert.equal(inferFormat(text),id);
  }
});
test('拼图每个段位可复原，已归位块不可移动，重试布局相同',()=>{
  for(let level=0;level<4;level++) for(let seed=0;seed<100;seed++){
    const board=puzzleFor(level,seed);
    assert.deepEqual(board,puzzleFor(level,seed));
    let tiles=board.order;
    assert.equal(tiles.length,[4,6,6,9][level]);
    assert.ok(tiles.every((p,i)=>p!==i));
    for (let i=0;i<tiles.length;i++) {
      tiles=swapTiles(tiles,i,tiles.indexOf(i));
      assert.equal(tiles[i],i);
      assert.equal(swapTiles(tiles,i,(i+1)%tiles.length),tiles);
    }
  }
});
test('三方线索支持重新配对，隐私副本分别识别漏遮与错遮',()=>{
  for(const caseId of ORDER){
    const {scene}=openScene({caseId,templateId:'roles'});
    const data=statements(scene,caseId);
    assert.equal(new Set(data.right.map(x=>x.record)).size,3);
    assert.notEqual(unmatchedLine(data,[0,1,2]),-1);
    let links=[null,null,null];
    data.left.forEach((x,i)=>{links=tieEnds(links,i,data.right.findIndex(y=>y.id===x.id));});
    assert.equal(unmatchedLine(data,links),-1);
    const changed=tieEnds(links,0,links[1]);
    assert.equal(changed[1],null);
    assert.equal(unmatchedLine(data,changed),0);
    const sheet=privacySheet(scene,3,caseId);
    if(caseId==='password') assert.ok(sheet.some(f=>f.label==='登录验证码' && f.secret));
    const correct=sheet.flatMap((x,i)=>x.secret?[i]:[]);
    assert.equal(correct.length,3);
    assert.deepEqual(inspectCopy(sheet,correct),{lost:[],leaks:[]});
    assert.equal(inspectCopy(sheet,correct.slice(1)).leaks.length,1);
    assert.equal(inspectCopy(sheet,sheet.map((_,i)=>i)).lost.length,3);
  }
});
test('安全接线四个段位 1200 种布线均能通过旋转接通原渠道，也能识别随附入口',()=>{
  for(let level=0;level<4;level++) for (let seed=0;seed<300;seed++){
    const board=wireFor(level,seed);
    assert.equal(traceWire(board,board.tiles).status,'open');
    const mask=[...board.tiles];
    for(const cell of board.path) {
      for(let n=0;n<4 && mask[cell]!==board.solution[cell];n++)mask[cell]=turnTile(mask[cell]);
      assert.equal(mask[cell],board.solution[cell]);
    }
    assert.equal(traceWire(board,mask).status,'safe');
    mask[board.cols*2-1]=W|(board.decoy===0?N:S);
    mask[board.decoy*board.cols+board.cols-1]=E|(board.decoy===0?S:N);
    assert.equal(traceWire(board,mask).status,'decoy');
  }
});

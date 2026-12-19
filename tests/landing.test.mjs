import {test} from 'node:test';
import assert from 'node:assert/strict';
import {advance,story,newStory,recap,contact} from '../src/landing.mjs';
import {episodes} from '../src/episodes.mjs';
import {ORDER,reward,newProfile} from '../src/micro.mjs';

function paths(answers={}) {
  const frames=story(answers);
  const last=frames.at(-1);
  if(!last.choice)return [{frames,answers}];
  return ['A','B'].flatMap(key=>paths({...answers,[last.choice]:key}));
}

test('第 35 关使用工坊的结算、收藏和重玩机制',()=>{
  assert.equal(ORDER[34],'police');
  const episode=episodes.police;
  assert.equal(episode.title,'落地之后');
  const game={name:episode.title,episode,case:{id:'police'},template:{id:episode.format}};
  const first=reward(newProfile(),game,[],'first');
  assert.equal(first.profile.best.police,3);
  assert.ok(first.profile.badges.includes('第一张画'));
  assert.equal(reward(first.profile,game,[],'again').earned,0);
  assert.doesNotMatch(contact,/\d{5,}/);
});

test('标题到目标条之间没有分支或提前结束的入口，两项指标在 01 才显示',()=>{
  let s=newStory();
  assert.equal(s.frame.id,'cover');
  while(!s.frame.choice){
    assert.equal(s.frame.meters,false);
    assert.equal(advance(s,'A'),s);
    s=advance(s);
  }
  assert.deepEqual([s.frame.choice,s.frame.pressure,s.frame.agency],[1,3,2]);
  assert.equal(advance(s),s);
  assert.equal(advance(s,'call-mom'),s);
  const a=advance(s,'A'), b=advance(s,'B');
  assert.deepEqual([a.frame.pressure,a.frame.agency,a.frame.view],[2,1,'volume']);
  assert.deepEqual([b.frame.pressure,b.frame.agency,b.frame.view],[3,3,'note']);
});

test('20 条路径都在核实来电后直接进入次日尾声，08:30 和小满出门上学',()=>{
  const all=paths();
  assert.equal(all.length,20);
  assert.equal(all.filter(p=>p.answers[3]==='B').length,4);
  for(const {frames,answers:a} of all){
    const early=a[3]==='B', together=!early&&a[4]==='A';
    const at=id=>frames.find(f=>f.id===id);
    const names=frames.map(f=>f.id);
    const ids=frames.filter(f=>f.choice).map(f=>f.choice);
    assert.deepEqual(ids,early?[1,2,3]:[1,2,3,4,5]);
    assert.equal(new Set(names).size,names.length);
    assert.ok(!frames.some(f=>['hours','elapsed','missed'].includes(f.view)||f.gesture==='hours'));
    assert.doesNotMatch(JSON.stringify(frames),/最后一个问题|划过时间线/);
    assert.equal(!!at('typo'),a[1]==='B'&&a[2]==='B');
    assert.equal(!!at('ready'),at('q3').agency>=3);
    assert.equal(!!at('wang'),at('q3').agency<3);
    assert.equal(at('operator').time,early?'18:07':'22:52');
    assert.equal(at('operator').agency,4);
    assert.equal(at('log').pressure,Math.max(0,at('operator').pressure-1));
    assert.equal(!!at('tremble'),at('log').pressure>=2);
    assert.equal(names[names.indexOf('press')+1],'askFriend');
    const morning=frames.filter(f=>f.act===5);
    assert.ok(morning.every(f=>!f.meters));
    assert.equal(names[names.indexOf(morning[0].id)-1],at('sit')?'sit':'case');
    assert.equal(morning[0].time,'08:28');
    assert.equal(morning[0].view,'morning');
    assert.ok(morning.every(f=>!f.choice));
    assert.ok(!names.includes('q6'));
    assert.equal(at('directory').art,'search');
    assert.equal(at('turn').art,'tinyroom');
    assert.equal(at('door').art,'walkout');
    assert.equal(at('door').action,'和小满去上学');
    assert.equal(at('door').agency,4);
    assert.equal(at('door').pressure,morning[0].pressure);
    assert.equal(!!at('fish1'),early);
    assert.equal(!!at('lid1'),together);
    assert.equal(!!at('bowl1'),!early&&!together);
    assert.equal(at('turn').gesture,'page');
    assert.equal(frames.at(-1).time,'08:30');
    assert.equal(frames.at(-1).id,'door');
    const outcome=recap(a);
    assert.doesNotMatch(JSON.stringify([frames,outcome,episodes.police]),/东门|西门|礼堂|迎新群|转发来源|学校日程/);
    assert.match(outcome.facts[1],early?/照片/:together?/小满/:/草稿/);
    assert.equal(outcome.facts[0].includes('第二通'),early);
    if(early){
      assert.doesNotMatch(JSON.stringify([frames,outcome]),/三十万|五十万|取保|收款人|私人账户|索款|职业规划|林检察官|奶奶|闹钟/);
    } else {
      const milestones=['ledger','verify','summons','condition','monitor','caught','isolate','silence','blame','guilt',
        'portfolio','future','form','reject','ruling','alarmOff','q4','stay','hope','alarmOn','voice','offer','parents',
        'draft','q5','unsent','stop','manual','truth','release','door'];
      assert.deepEqual(names.filter(id=>milestones.includes(id)),milestones);
      assert.equal(at('alarmOff').pressure,4);
      assert.ok(at('alarmOn').pressure<at('stay').pressure);
      assert.equal(at('alarmOn').agency,at('stay').agency);
      assert.ok(at('voice').pressure>at('alarmOn').pressure);
      assert.equal(at('alarmOff').on,true);
      assert.equal(at('alarmOn').on,false);
      assert.doesNotMatch(JSON.stringify(frames.slice(0,names.indexOf('voice'))),/五十万|三十万|陈某某/);
      assert.equal(at('voice').together,together);
      assert.equal(at('voice').art,together?'listening':'after');
      assert.equal(!!at('fridge'),!together);
      assert.equal(!!at('both'),a[5]==='B');
      assert.equal(!!at('push'),at('stop').agency<2);
      assert.equal(at('manual').gesture,'dial');
    }
    let s=newStory();
    for(const f of frames) {
      assert.deepEqual(s.frame,f);
      assert.ok([f.agency,f.pressure].every(n=>n>=0&&n<=4));
      if(f.choice)assert.equal(f.options.length,2);
      s=advance(s,({portfolio:'fox',future:'shanghai'})[f.id]??a[f.choice]);
    }
    assert.equal(s.frame.id,'door');
  }
});

test('长线的两幅画和两种毕业计划都能填表，质疑紧扣自己的原话，作品不会改变分数',()=>{
  const long=paths().filter(p=>p.answers[3]==='A');
  assert.equal(long.length,16);
  for(const {answers,frames} of long){
    for(const [portfolio,piece] of [['fox','小狐狸'],['street','伦敦']]){
      for(const [city,place] of [['shanghai','回上海'],['london','留在伦敦']]){
        let s=newStory();
        for(const original of frames) {
          const f=s.frame;
          assert.equal(f.id,original.id);
          assert.equal(f.pressure,original.pressure);
          assert.equal(f.agency,original.agency);
          if(f.id==='portfolio'||f.id==='future'){
            assert.equal(advance(s),s);
            assert.equal(advance(s,'B'),s);
          }
          if(f.id==='form'||f.id==='reject'){
            assert.ok(f.project.name.includes(piece));
            assert.ok(f.project.job.includes(place));
          }
          if(f.id==='reject'){
            assert.equal(f.who,'林检察官');
            assert.ok(f.line.includes(piece));
            assert.ok(f.line.includes(place));
          }
          s=advance(s,({portfolio,future:city})[f.id]??answers[f.choice]);
        }
        assert.deepEqual(recap(s.answers),recap(answers));
        assert.equal(s.frame.id,'door');
      }
    }
  }
});

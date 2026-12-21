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
  assert.equal(reward(first.profile,game,[],'again').medals.length,0);
  assert.doesNotMatch(contact,/\d{5,}/);
});

const pick=s=>Object.fromEntries([...s].map((k,i)=>[i+1,k]));
const full=paths();
const game={name:episodes.police.title,episode:episodes.police,case:{id:'police'},template:{id:'transfer'}};
const play=(answers)=>{
  let state=newStory();
  for(let i=0;i<90&&!state.frame.last;i++){
    const f=state.frame;
    const input=f.choice?answers[f.choice]:answers[f.gesture];
    const next=advance(state,input);
    assert.notEqual(next,state,'stuck on '+f.id);
    assert.deepEqual(next.frame,story(answers)[next.index],f.id);
    state=next;
  }
  assert.equal(state.frame.last,true);
  return state;
};

test('落地和安顿先于涉案电话，线性页不能抢答，书和城市都要亲手选',()=>{
  let s=newStory();
  assert.equal(s.frame.id,'cover');
  while(!s.frame.choice){
    assert.equal(advance(s,'A'),s);
    s=advance(s);
  }
  assert.deepEqual([s.frame.choice,s.frame.pressure,s.frame.agency],[1,4,1]);
  assert.equal(advance(s),s);
  assert.equal(advance(s,'call-mom'),s);
  const opening=story().map(f=>f.line).join('');
  for(const word of ['上海','交换','妈妈','室友','小满','开学典礼','英国移民局华语办公室','签证','浦东公安分局','银行卡','308 万','021587','大使馆','锁好门','二十四小时'])assert.ok(opening.includes(word));
  for(const field of ['portfolio','city']){
    while(s.frame.gesture!==field)s=advance(s,s.frame.choice?'A':undefined);
    assert.equal(advance(s),s);
    assert.equal(advance(s,'__proto__'),s);
    s=advance(s,field==='portfolio'?'street':'london');
  }
});

test('所有选择都有数值反馈，选项最多两个，不会因一次误判直接结算',()=>{
  const outcomes=new Set();
  for(const {frames,answers} of full){
    const last=frames.at(-1);
    outcomes.add(last.outcome);
    assert.equal(new Set(frames.map(f=>f.id)).size,frames.length);
    assert.equal(last.last,true);
    assert.equal(frames.filter(f=>f.last).length,1);
    assert.equal(recap(answers).outcome,last.outcome);
    for(const [index,f] of frames.entries()){
      assert.ok(f.pressure>=0&&f.pressure<=4&&f.agency>=0&&f.agency<=4);
      assert.ok((f.line.match(/。/g)||[]).length<=1,f.id);
      assert.doesNotMatch(f.line,/最后一个问题|西门|东门|取材于公开案例/);
      if(f.choice){
        assert.equal(f.options.length,2);
        const after=frames[index+1];
        assert.ok(after.change.some(Boolean),f.id);
        assert.ok(!after.last);
        assert.deepEqual(after.change,[after.pressure-f.pressure,after.agency-f.agency]);
      }else assert.ok(f.action&&!f.options);
    }
    if(last.outcome==='lost'){
      assert.equal(answers[5],'A');
      assert.equal(last.id,'support');
      assert.ok(frames.find(f=>f.id==='paid'));
    }else{
      assert.equal(last.id,'door');
      assert.equal(last.time,'08:30');
      assert.ok(frames.find(f=>f.id==='dial'));
      assert.ok(!frames.find(f=>f.id==='paid'));
    }
  }
  assert.deepEqual(outcomes,new Set(['clear','close','lost']));
});

test('号码吻合后只接听，第一处分歧是小满的晚饭消息，五次抉择共 18 条路径',()=>{
  const shared=story();
  assert.equal(shared.at(-1).view,'eggs');
  assert.equal(shared.at(-1).time,'18:35');
  assert.deepEqual(shared.filter(f=>f.choice).map(f=>f.choice),[1]);
  assert.equal(shared.find(f=>f.id==='ringBack').action,'接起来，问是哪张银行卡');
  assert.equal(full.length,18);
  for(const {answers,frames} of full){
    const route=Object.values(answers).join('');
    const transfer=/^B[AB]AA/.test(route);
    const fail=transfer&&route[4]==='A';
    const expected=fail?'lost':route[2]==='A'||route==='BABA'?'close':'clear';
    const checkpoint=fail?5:route[2]==='A'?3:route==='BABA'?4:0;
    assert.deepEqual(frames.filter(f=>f.choice).map(f=>f.choice),transfer?[1,2,3,4,5]:[1,2,3,4]);
    const report=recap(answers);
    assert.deepEqual([report.outcome,report.checkpoint],[expected,checkpoint],route);
    assert.equal(report.issues.length,fail?3:expected==='clear'?0:route[0]==='B'&&route[2]==='A'?2:1);
    assert.equal(report.facts.length,3);
    if(transfer)assert.deepEqual(frames.slice(frames.findIndex(f=>f.id==='forward')).slice(0,4).map(f=>f.id),
      ['forward','hesitate','threaten','q5']);
    if(!fail){
      const at=id=>frames.find(f=>f.id===id).time;
      assert.deepEqual([at('dial'),at('bombard'),at('dinner')],transfer?['23:09','23:16','23:25']:['22:55','23:01','23:10']);
    }
  }
});

test('问卡后先澄清资金方向，再索要尾号、接视频，警号不能替代交易证据',()=>{
  const scenes=story();
  const start=scenes.findIndex(f=>f.id==='pickup');
  const lines=scenes.slice(start,start+6);
  assert.deepEqual(lines.map(f=>f.id),['pickup','deposit','lastDigits','videoCall','credential','detain']);
  assert.deepEqual(lines.map(f=>f.who),['我','王警官','我','王警官','我','王警官']);
  assert.match(lines[0].line,/哪张银行卡.*学费/);
  assert.match(lines[1].line,/学费.*打进/);
  assert.match(lines[2].line,/尾号/);
  assert.match(lines[3].line,/核实.*身份.*视频.*证件/);
  assert.equal(lines[4].view,'credential');
  assert.match(lines[4].action,/哪天/);
  assert.match(lines[5].line,/流水.*嫌疑人/);
  assert.ok(lines[2].agency>lines[4].agency);
  assert.ok(lines.every(f=>!f.choice));
});

test('被监视、规划受挫、看到希望都发生在索款前，室友出场取决于是否开门',()=>{
  for(const {frames,answers} of full){
    const order=['immigration','accused','handover','officer','redial','lookup','press','ringBack','pickup','credential',
      'journey','isolate','monitor','caught','q1','wear','guilt','sorry','protest','threat','apology','explain',
      'portfolio','future','sendPlan','ruling','twist','rejected','alarmOff','chance','promise','alarmOn','fee','q2',
      'bargain','lie','q3','compare','payee','q4'];
    const seq=order.map(id=>frames.findIndex(f=>f.id===id));
    assert.ok(seq.every((i,n)=>i>=0&&(!n||i>seq[n-1])));
    const get=id=>frames.find(f=>f.id===id);
    assert.equal(!!get('openDoor'),answers[1]==='A');
    assert.match(get('sorry').aside||get('sorry').line,answers[1]==='A'?/交易记录/:/一位奶奶/);
    assert.match(get('sendPlan').line,/自白书和行动轨迹/);
    assert.match(get('doubt').line,answers[1]==='A'&&answers[2]==='B'?/商量/:/讲价/);
    assert.match(get('payee').line,answers[1]==='A'||answers[3]==='B'?/一个人/:/陈某某/);
    assert.equal(get('alarmOff').on,true);
    assert.equal(get('alarmOn').on,false);
    assert.ok(get('alarmOff').pressure>get('alarmOn').pressure);
    assert.equal(get('fee').art==='listening',answers[1]==='A');
    assert.match(get('wear').line,answers[1]==='A'?/小满/:/一个多小时/);
    assert.ok(frames.slice(0,seq[order.indexOf('fee')]).every(f=>!/[五三]十万/.test(f.line)));
  }
});

test('两种画和两座城市都会被用于反问，文书填写不计分且不改变结局',()=>{
  for(const {answers,frames} of full){
    for(const portfolio of ['fox','street'])for(const city of ['shanghai','london']){
      const a={...answers,portfolio,city};
      const track=story(a);
      const q=track.find(f=>f.id==='twist');
      assert.match(q.line,city==='shanghai'?/上海/:/伦敦/);
      assert.match(q.line,portfolio==='fox'?/画童书/:/做动画/);
      assert.equal(track.at(-1).outcome,frames.at(-1).outcome);
      assert.deepEqual(recap(a).issues,recap(answers).issues);
    }
  }
  const end=play({...pick('ABBB'),portfolio:'street',city:'london'});
  assert.deepEqual(advance(end,{retry:1}).answers,{});
  assert.deepEqual(advance(end,{retry:2}).answers,{1:'A',portfolio:'street',city:'london'});
  assert.equal(advance(end,{retry:5}),end);
});

test('压力和主动权改变追问后的处境，只有本人明确授权的模拟转出才会损失',()=>{
  const safe=story(pick('AAAA')),risk=story(pick('BAAA'));
  assert.equal(safe.at(-1).outcome,'close');
  assert.equal(risk.at(-1).choice,5);
  assert.equal(recap(pick('BAAA')),null);
  assert.notEqual(safe.find(f=>f.id==='push').line,risk.find(f=>f.id==='push').line);
  assert.equal(recap(pick('BABA')).outcome,'close');
  assert.equal(recap(pick('BABB')).outcome,'clear');
  assert.equal(recap(pick('BAAAB')).outcome,'close');
  assert.equal(recap(pick('BAAAA')).outcome,'lost');
});

test('战报只记录走过的风险，纠正时保留画作和城市，旧错误不会残留或重复刷奖励',()=>{
  for(const {answers} of full){
    const summary=recap(answers);
    const result=reward(newProfile(),game,summary.issues,'run');
    const before=summary.outcome;
    assert.equal(result.stars,3-summary.issues.length);
    if(before==='lost'){
      assert.ok(!('earned' in result));
      assert.equal(result.profile.best.police,undefined);
      assert.deepEqual(result.profile.badges,[]);
    }
    if(!summary.checkpoint)continue;
    const s=play({...answers,portfolio:'street',city:'london'});
    const retry=advance(s,{retry:summary.checkpoint});
    assert.equal(retry.frame.choice,summary.checkpoint);
    assert.equal(retry.answers.city,'london');
    assert.equal(retry.answers.portfolio,'street');
    assert.equal(retry.answers[summary.checkpoint],undefined);
    const fixed=reward(result.profile,game,[],'run');
    assert.equal(fixed.profile.history.length,1);
    assert.equal(fixed.profile.best.police,3);
    assert.equal(fixed.profile.errors.length,0);
    assert.equal(reward(fixed.profile,game,[],'again').medals.length,0);
  }
});

test('索款时明确谁给谁转钱，核实时区分来电显示和自己拨出的官网号码',()=>{
  for(const {frames,answers} of full){
    const find=id=>frames.find(f=>f.id===id);
    const {line,options}=find('q4');
    assert.match(line,/王警官.*账号.*妈妈.*陈某某.*三十万/);
    assert.match(options[0],/王警官.*陈某某/);
    assert.match(options[1],/挂断.*官网.*浦东警方/);
    if(answers[4]==='B')assert.equal(find('forward'),undefined);
    if(!find('dial'))continue;
    assert.match(find('dial').line,/浦东公安官网/);
    assert.match(find('numberCheck').line,/来电显示.*值班室/);
    assert.match(find('explainNumber').line,/来电显示可以伪造.*官网.*自己拨/);
    assert.doesNotMatch([...frames.map(f=>f.line),...recap(answers).facts].join(''),/箭头/);
  }
});

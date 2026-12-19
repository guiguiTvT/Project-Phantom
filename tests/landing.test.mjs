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
  assert.deepEqual([s.frame.choice,s.frame.pressure,s.frame.agency],[1,3,2]);
  assert.equal(advance(s),s);
  assert.equal(advance(s,'call-mom'),s);
  const opening=story().map(f=>f.line).join('');
  for(const word of ['上海','交换','妈妈','室友','小满','开学典礼','银行卡','浦东'])assert.ok(opening.includes(word));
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
      assert.equal(answers[6],'A');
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

test('独立拨出要经历回拨、追来电、短信和上学，不能剧透未经历的金额或人物',()=>{
  const answers=pick('B');
  const track=story(answers);
  assert.equal(play(answers).frame.outcome,'clear');
  assert.deepEqual(track.filter(f=>f.choice).map(f=>f.choice),[1]);
  for(const id of ['decline','dial','checkCall','operator','numberCheck','explainNumber','bombard','newText','dinner','turn','door'])assert.ok(track.some(f=>f.id===id));
  assert.doesNotMatch([...track.map(f=>f.line),...recap(answers).facts].join(''),/三十万|五十万|取保|奶奶|林妍|规划表/);
});

test('被监视、规划受挫、看到希望都发生在索款前，室友出场取决于是否开门',()=>{
  for(const {frames,answers} of full.filter(p=>p.answers[1]==='A')){
    const order=['monitor','caught','q2','wear','guilt','portfolio','future','sendPlan','ruling','twist','rejected','alarmOff','chance','promise','alarmOn','fee','q3','bargain','lie','q4','compare','payee','q5'];
    const seq=order.map(id=>frames.findIndex(f=>f.id===id));
    assert.ok(seq.every((i,n)=>i>=0&&(!n||i>seq[n-1])));
    const get=id=>frames.find(f=>f.id===id);
    assert.equal(get('alarmOff').on,true);
    assert.equal(get('alarmOn').on,false);
    assert.ok(get('alarmOff').pressure>get('alarmOn').pressure);
    assert.equal(get('fee').art==='listening',answers[2]==='A');
    assert.match(get('wear').line,answers[2]==='A'?/小满/:/一个多小时/);
    assert.ok(frames.slice(0,seq[15]).every(f=>!/[五三]十万/.test(f.line)));
  }
});

test('两种画和两座城市都会被用于反问，文书填写不计分且不改变结局',()=>{
  for(const {answers,frames} of full.filter(p=>p.answers[1]==='A')){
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
  play({...pick('AABBB'),portfolio:'street',city:'london'});
});

test('压力和主动权改变追问后的处境，只有本人明确授权的模拟转出才会损失',()=>{
  const safe=story(pick('AAAAA')),risk=story(pick('ABAAA'));
  assert.equal(safe.at(-1).outcome,'close');
  assert.equal(risk.at(-1).choice,6);
  assert.equal(recap(pick('ABAAA')),null);
  assert.notEqual(safe.find(f=>f.id==='push').line,risk.find(f=>f.id==='push').line);
  assert.equal(recap(pick('ABABA')).outcome,'close');
  assert.equal(recap(pick('ABABB')).outcome,'clear');
  assert.equal(recap(pick('ABAAAB')).outcome,'close');
  assert.equal(recap(pick('ABAAAA')).outcome,'lost');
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
    if(answers[1]==='A'){
      const {line,options}=find('q5');
      assert.match(line,/王警官.*账号.*妈妈.*陈某某.*三十万/);
      assert.match(options[0],/王警官.*陈某某/);
      assert.match(options[1],/挂断.*官网.*浦东警方/);
      if(answers[5]==='B')assert.equal(find('forward'),undefined);
    }
    if(!find('dial'))continue;
    assert.match(find('dial').line,/浦东公安官网/);
    assert.match(find('numberCheck').line,/来电显示.*值班室/);
    assert.match(find('explainNumber').line,/来电显示可以伪造.*官网.*自己拨/);
    assert.doesNotMatch([...frames.map(f=>f.line),...recap(answers).facts].join(''),/箭头/);
  }
});

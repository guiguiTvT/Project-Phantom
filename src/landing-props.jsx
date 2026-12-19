import React, { useEffect, useState } from 'react';
import {
  CalendarDays, ChevronRight, Clock3, ContactRound, Delete,
  Image as Photo, Landmark, MapPin, MessageCircle, Mic,
  NotebookPen, Pencil, Phone, PhoneIncoming, PhoneOutgoing, Plane, Search,
  Video, VideoOff, Volume2, Wifi,
} from 'lucide-react';
import { contact, imagePath, projects, cities } from './landing.mjs';

const family='妈妈', friend='室友小满', momText='落地了没？忙的话给我发个句号也行。';
const keyText='钥匙我留了一把在前台。别忘了明天九点开学典礼！';
const eggText='我在厨房煮面。鸡蛋要全熟还是溏心？';

function Avatar({mom}) {
  return <span aria-hidden className={'td-avatar '+(mom?'td-mother':'td-xiao')}/>;
}
function Notification({mom,children}){
  return <div className="td-toast">
    <Avatar mom={mom}/><div><b>{mom?family:friend}</b><small> 现在</small><div>{children}</div></div>
  </div>;
}
function Bubble({mine,children}) {
  return <div className={'td-bubble'+(mine?' mine':'')}>{children}</div>;
}
function Window({name,icon:Icon=MessageCircle,children,theme=''}) {
  return <div className={'td-window '+theme}>
    <div className="td-bar"><Icon/><b>{name}</b><i/><i/><i/></div>
    <div className="td-inside">{children}</div>
  </div>;
}
function Reminder({now=false}){
  return <div className="td-reminder"><CalendarDays/><div><strong>{now?'今天':'明早'} 08:30</strong><div>和小满出门</div></div></div>;
}
function Ring({answered=false,pick}){
  return <div className={'td-ring'+(answered?' picked':'')}>
    {pick?<button className="td-receiver" aria-label="接听上海来电" onClick={()=>pick()}><Phone fill="currentColor"/></button>
      :<div className="td-receiver"><Phone fill="currentColor"/></div>}
    <div><strong>上海</strong><div>{answered?'通话中':'来电'}</div></div><Wave/>
  </div>;
}
function Wave(){
  return <span className="td-wave" aria-hidden>{[3,6,4,9,5,8,3,7,10,4,6,3,5].map((n,i)=>
    <i key={i} style={{height:n*10+'%',animationDelay:i*-.14+'s'}}/>)}</span>;
}
function Ticket({note}){
  return <div className="td-ticket">
    <div className="td-bar"><Plane/> 登机牌 <b>BOARDING PASS</b></div>
    <div className="td-route">PVG <span>✈</span> LHR</div>
    {note?<div className="td-note"><Pencil/>上海浦东　王浩</div>:<div className="td-note">上海　→　伦敦　 /　交换生</div>}
    <div className="td-code"/>
  </div>;
}
function CardImage({scene='officer',alt='两年前的采访照片，王浩戴着眼镜，手持蓝色文件夹'}){
  return <div role="img" aria-label={alt} className={'td-crop td-'+scene}/>;
}
function Interview({name}) {
  return <Window name={name} icon={Search} theme="td-article">
    <CardImage/><b>人物专访　｜　王浩</b><small>上海浦东　·　两年前</small>
  </Window>;
}
function Numbers({out,log,prepared}) {
  return <Window name={log?'通话记录':out?'已接通　·　值班电话':prepared?'来电等待':'通话中'} icon={Phone}>
    {!out&&<div className="td-num"><PhoneIncoming/><div><small>{log?'18:06　来电':'来电显示'}</small><b>{contact}</b></div></div>}
    <div className="td-num"><PhoneOutgoing/><div><small>{out?'我拨出的电话':log?'去电':'官网公布的办公号码'}</small><b>{contact}</b></div></div>
    {out&&<div className="td-live"><Wave/> 通话中</div>}
  </Window>;
}
export function Dial({next,sound}){
  const [digits,set]=useState('');
  const last=contact.slice(-4);
  const wrong=digits.length===4 && digits!==last;
  function enter(d){
    if(d==='拨出') {if(digits===last)next();return;}
    if(d==='删除')set(digits.slice(0,-1));
    else if(digits.length<4 || wrong)set((wrong?'':digits)+d);
    sound.sfx('key'+(digits.length%4));
  }
  useEffect(()=>{
    const press=e=>{
      if(e.repeat || e.altKey || e.ctrlKey || e.metaKey)return;
      if(/^\d$/.test(e.key)) enter(e.key);
      if(e.key==='Backspace'){e.preventDefault();enter('删除');}
      if(e.key==='Enter' && !e.target.closest('button,a'))enter('拨出');
    };
    window.addEventListener('keydown',press);
    return ()=>window.removeEventListener('keydown',press);
  });
  return <Window name="官网　/　值班电话" icon={Landmark} theme="td-dial">
    <strong>{contact}</strong>
    <div className="td-codeentry" aria-live="polite">{wrong?'尾号不一致':digits.padEnd(4,'＿')}</div>
    <div className="td-pad">{['1','2','3','4','5','6','7','8','9','删除','0','拨出'].map(d=>
      <button key={d} aria-label={d} onClick={()=>enter(d)} disabled={d==='拨出'&&digits!==last}>
        {d==='删除'?<Delete/>:d==='拨出'?<Phone/>:d}</button>)}</div>
  </Window>;
}

// Both feeds are illustrations. A change of angle makes the caller's comment
// about a private movement land without requesting any device permissions.
function Feeds({door=false,look}){
  return <Window name="视频连线中" icon={Video} theme="td-feed">
    <div className={'td-cameras'+(door?' door':'')}>
      <div className="td-shot"><CardImage scene="cam" alt="笔记本摄像头里的我"/><b>电脑</b></div>
      <div className="td-shot"><div role="img" aria-label="手机拍到反锁的房门" className="td-crop td-hallway"/><b>手机</b></div>
    </div>
    <div className="td-record"><i/> 两路画面已连接 {door?<Wave/>:<button onClick={()=>look()}>查看门口 <ChevronRight/></button>}</div>
  </Window>;
}

function Journey(){
  return <Window name="从学生公寓出发" icon={MapPin}>
    <div className="td-trip">
      <i/><span/><i/><span/><i/><span/><MapPin/>
    </div>
    <div className="td-trip-names"><b>公寓</b><small>换乘两次</small><b>中国驻英使馆</b></div>
  </Window>;
}
function Work({item}) {
  return <span role="img" aria-label={item.name} className={'td-portfolio-art '+item.id}/>;
}
function Portfolio({pick}){
  return <Window name="我的作品集" icon={NotebookPen} theme="td-folio">
    <div className="td-art-list">
      {Object.values(projects).map(p=><button key={p.id} onClick={()=>pick(p.id)} aria-label={p.subject}>
        <Work item={p}/><b>{p.subject}</b>
      </button>)}
    </div>
  </Window>;
}
function Plan({project,turnedIn,pick}){
  return <div className="td-letter">
    <div className="td-letter-head"><Pencil/>职业规划表</div>
    <div className="td-attachment"><Work item={project}/>
      <div><small>代表作品</small><b>《{project.name}》</b></div>
    </div>
    <small>交换期间</small><div className="td-ink">{project.term}</div>
    <small>毕业以后</small>
    {pick?<div className="td-destinations">{Object.entries(cities).map(([id,name])=>
      <button key={id} onClick={()=>pick(id)}>{name}{project.work}</button>
    )}</div>:<div className="td-ink">{project.job}</div>}
    {turnedIn&&<span className="td-opened">已读</span>}
  </div>;
}
function Prosecutor({answered}){
  return <div className={'td-ring td-cold'+(answered?' picked':'')}>
    <div className="td-receiver"><Phone fill="currentColor"/></div>
    <div><strong>{answered?'林检察官':'陌生来电'}</strong><div>上海　·　{answered?'通话中':'语音通话'}</div></div><Wave/>
  </div>;
}
function Alarm({on,toggle,action}){
  return <div className="td-alarm">
    <div className="td-clock-head"><Clock3/>明早　·　和小满出门</div>
    <button onClick={toggle} role="switch" aria-checked={on} aria-label={action} className={on?'set':''}>
      <strong>08:30</strong><span>{on?'已开启':'已关闭'}</span><i/>
    </button>
  </div>;
}
function Draft({clear,erased}){
  return <Window name="妈妈" icon={MessageCircle}>
    <Bubble>到公寓了吗？我等着看你的豪宅呢。</Bubble>
    <div className="td-pending"><small>{erased?'已删除　·　未发送':'草稿　·　未发送'}</small>
      <div className="td-delete-row"><div>{erased?'':'妈，学校说还要补交一笔钱，三十万……'}<i/></div>
        {clear&&<button aria-label="删掉草稿" disabled={erased} onClick={clear}><Delete/></button>}
      </div>
    </div>
  </Window>;
}

function Amount({view}) {
  const bill=['account','offer','difference'].includes(view);
  return <Window name={bill?'对方发来一条消息':'通话中'} icon={bill?MessageCircle:Phone}>
    <small>{view==='budget'?'家里能凑到的数额':'取保金额（元）'}</small>
    <div className="td-figure">{view==='offer'&&<del>500,000</del>}<strong>{view==='tuition'?'500,000':'300,000'}</strong></div>
    {bill&&<div className="td-payee"><ContactRound/>收款人 <b>陈某某</b></div>}
    {view==='difference'&&<div>差额　200,000</div>}
  </Window>;
}

function Photos({p}) {
  return <div className="td-pair" style={{'--slide':(100-p)*.7+'%','--slope':(100-p)*.065+'deg'}}>
    {['我的搜索结果','小满的搜索结果'].map(name=><div key={name}><CardImage/><b>{name}</b></div>)}
  </div>;
}
function Sketch({p}){
  return <div className="td-sketch">
    <img src={imagePath('folio')} alt="铅笔淡彩画。半开的箱子、桌子和两条鱼一样的拖鞋，窗外只露出一角红砖楼。"/>
    {p<100&&<div className="td-hardback" style={{transform:'rotateY('+p*.94+'deg)'}}><NotebookPen/><b>我的速写本</b><small>01　 /　 伦敦</small></div>}
  </div>;
}

// Props are the messages, devices and objects in the story. They never provide
// additional exit routes, or tell the player how a decision will affect the meters.
export function Prop({frame:f,progress,next,sound,act,acted}){
  switch(f.view){
    case 'inbox':return <><span className="td-online"><Wifi/> 已连接网络</span><Notification mom>{momText}</Notification><Notification>{keyText}</Notification></>;
    case 'mom':return <Window name={family}><Bubble>{momText}</Bubble><Bubble mine>。</Bubble><Bubble>你还真就发个句号啊。</Bubble></Window>;
    case 'keys':return <><Window name={family}><Bubble mine>落地了！等我到公寓，给你看我的英国“豪宅”。</Bubble></Window><Notification>{keyText}</Notification></>;
    case 'calendar':return <><Reminder/><Ring pick={next}/></>;
    case 'first':case 'bank':return <Ring answered/>;
    case 'luggage':case 'note':return <Ticket note={f.view==='note'}/>;
    case 'volume':return <><Ring answered/><div className="td-volume"><Volume2/><span/></div></>;
    case 'sms':return <Window name="短信　·　刚刚"><b>王浩　 /　上海浦东</b><small>办公号码</small><strong>{contact}</strong></Window>;
    case 'directory':return <Window name="上海浦东　/　公开信息" icon={Landmark}>
      <small>办公号码</small><strong>{contact}</strong>
      <button className="td-hit" onClick={()=>next()}><CardImage/><div><b>专访　王浩</b><small>两年前</small></div><ChevronRight/></button>
    </Window>;
    case 'press':case 'more':return <Interview name={f.view==='press'?'王浩　上海浦东':'另一篇报道　/　转载'}/>;
    case 'askFriend':return <Window name={friend}><Bubble mine>小满，你能帮我搜个人吗？<br/>王浩，上海浦东。</Bubble></Window>;
    case 'friendPhoto':return <Interview name="小满发来一张图片"/>;
    case 'match':return <Photos p={progress}/>;
    case 'copies':return <Window name={friend}>
      <div className="td-double"><CardImage/><CardImage/></div>
      <Bubble>搜出来第一张就是啊。</Bubble>
    </Window>;
    case 'typo':return <Window name={friend}><div className="td-typo">等一<span>吓</span>│</div></Window>;
    case 'prepared':case 'numbers':case 'outgoing':case 'log':
      return <Numbers prepared={f.view==='prepared'||f.id==='arrows'||(f.id==='q3'&&f.agency>=3)} out={f.view==='outgoing'} log={f.view==='log'}/>;
    case 'connected':return <Ring answered/>;
    case 'journey':return <Journey/>;
    case 'calendarOnly':return <Reminder/>;
    case 'monitor':case 'watch':return <Feeds door={f.view==='watch'} look={next}/>;
    case 'unanswered':return <><div className="td-record"><i/> 视频连线中</div><Notification mom>到公寓了吗？我等着看你的豪宅呢。</Notification></>;
    case 'watched':return <div className="td-record"><i/> 视频连线中 <Wave/></div>;
    case 'quiet':return null;
    case 'portfolio':return <Portfolio pick={next}/>;
    case 'future':return <Plan project={f.project} pick={next}/>;
    case 'plan':case 'reject':return <Plan project={f.project} turnedIn={f.view==='reject'}/>;
    case 'prosecutor':case 'ruling':return <Prosecutor answered={f.view==='ruling'}/>;
    case 'alarm':return <Alarm on={acted?!f.on:f.on} action={f.action} toggle={act}/>;
    case 'rescue':return <Window name="王警官　/　语音" icon={Mic}><div className="td-live"><Volume2/><Wave/></div></Window>;
    case 'draft':case 'unsent':return <Draft clear={f.view==='unsent'?act:null} erased={acted}/>;
    case 'alone':return <Window name="视频连线中" icon={Video} theme="td-webcam small">
      <CardImage scene="cam" alt="视频窗里，自己的脸在电脑的冷光下。"/><span className="td-live"><i/> 摄像头已开启</span>
    </Window>;
    case 'eggs':return <Notification>{eggText}</Notification>;
    case 'supper':return <span className="td-online"><VideoOff/> 已结束视频</span>;
    case 'voice':return <Window name="王警官　/　语音" icon={Mic}><div className="td-live"><Volume2/><Wave/> {f.seconds}″</div><small>{f.together?'我和小满一起听':'房间里只剩我一个人'}</small></Window>;
    case 'account':case 'offer':case 'difference':case 'budget':case 'tuition':return <Amount view={f.view}/>;
    case 'both':return <Window name="王警官"><Bubble>得先交五十万。</Bubble><Bubble mine>我家最多也只能凑到三十万……</Bubble><Bubble>三十万应该也可以。</Bubble></Window>;
    case 'manual':return <Dial next={next} sound={sound}/>;
    case 'tremble':case 'relief':return <span className="td-online"><Avatar/> 小满　·　室友</span>;
    case 'sit':return <span className="td-online"><Clock3/> 我们安静地坐了一会儿</span>;
    case 'case':return f.together?null:<Window name="我发给小满的照片" icon={Photo}><div role="img" className="td-case" aria-label="我的行李箱卡在床边"/></Window>;
    case 'morning':return <Reminder now/>;
    case 'sketch':return <Sketch p={progress}/>;
    case 'drawing':case 'thought':return <Sketch p={100}/>;
    case 'door':return null;
    default:return null;
  }
}

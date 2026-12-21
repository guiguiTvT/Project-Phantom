import React, { useEffect, useRef, useState } from 'react';
import {
  CalendarDays, ChevronRight, Pause, Play, FolderCheck, Clock3, ContactRound, Delete,
  Landmark, MapPin, MessageCircle, Mic,
  NotebookPen, Pencil, Phone, PhoneOff, PhoneIncoming, Plane, Search,
  Video, VideoOff, Volume2, Wifi,
} from 'lucide-react';
import { contact, imagePath, projects, cities } from './landing.mjs';

const family='妈妈', friend='室友小满', momText='落地了没？再激动也得给我发个句号报平安啊。';
const keyText='公寓的钥匙放前台啦，明早八点半一起去学校！';
const eggText='我在煮面，水已经开了，鸡蛋要全熟还是溏心？';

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
function Ring({answered=false,pick,region='上海'}){
  return <div className={'td-ring'+(answered?' picked':'')}>
    {pick?<button className="td-receiver" aria-label="接听来电" onClick={()=>pick()}><Phone fill="currentColor"/></button>
      :<div className="td-receiver"><Phone fill="currentColor"/></div>}
    <div><strong>{region}</strong><div>{answered?'通话中':pick?'接听来电':'来电'}</div></div><Wave/>
  </div>;
}
function Wave(){
  return <span className="td-wave" aria-hidden>{[3,6,4,9,5,8,3,7,10,4,6,3,5].map((n,i)=>
    <i key={i} style={{height:n*10+'%',animationDelay:i*-.14+'s'}}/>)}</span>;
}
function Ticket(){
  return <div className="td-ticket">
    <div className="td-bar"><Plane/> 登机牌 <b>BOARDING PASS</b></div>
    <div className="td-route">PVG <span>✈</span> LHR</div>
    <div className="td-note">上海　→　伦敦　 /　交换生</div>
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
function Numbers({out,log,prepared,time}) {
  return <Window name={log?'通话记录':out?'浦东公安值班室':prepared?'来电等待':'通话中'} icon={Phone}>
    {!out&&<div className="td-num">{log?<Phone/>:<PhoneIncoming/>}<div><small>{log?'18:06　对方打来时显示的号码':'来电显示'}</small><b>{contact}</b></div></div>}
    <div className="td-num"><Landmark/><div><small>{out?'我按官网号码拨出的电话':log?time+'　我按官网号码拨出':'官网公布的办公号码'}</small><b>{contact}</b></div></div>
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
      if(e.target.closest('dialog,.jr-open') || e.repeat || e.altKey || e.ctrlKey || e.metaKey)return;
      if(/^\d$/.test(e.key)) enter(e.key);
      if(e.key==='Backspace'){e.preventDefault();enter('删除');}
      if(e.key==='Enter' && !e.target.closest('button,a'))enter('拨出');
    };
    window.addEventListener('keydown',press);
    return ()=>window.removeEventListener('keydown',press);
  });
  return <Window name="浦东公安官网　/　值班电话" icon={Landmark} theme="td-dial">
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

function VideoIdentity(){
  return <Window name="视频连线中" icon={Video} theme="td35-video">
    <div className="td35-split">
      <div className="td35-badge">
        <CardImage alt="视频里，证件上的人和专访照片里的王浩长得一样"/>
        <div><small>警官证</small><b>王浩</b><span>警号 021587</span></div>
      </div>
      <div className="td-shot"><CardImage scene="cam" alt="我的视频画面"/><b>我</b></div>
    </div>
    <div className="td-live"><i/>电脑镜头已开启 <Wave/></div>
  </Window>;
}

// A staged illustration only. Never capture a recording, handwriting or user data.
function Statement({acted}){
  return <Window name="道歉视频　·　模拟" icon={Video} theme="td35-statement">
    <div className="td-shot">
      <CardImage scene="cam" alt="画面里的我对着电脑镜头"/>
      <b>{acted?'●　录制中':'等待录制'}</b>
    </div>
    <div className="td35-writing" data-write={acted}>
      <Pencil/><span>{acted?'我自愿配合调查':'手写声明'}</span>
    </div>
  </Window>;
}

function Materials(){
  return <Window name="王警官要的材料" icon={NotebookPen}>
    <div className="td35-sent"><FolderCheck/>道歉视频和手写声明已提交</div>
    <div className="td35-checklist">
      {['自白书','行动轨迹','职业规划表'].map(title=><div key={title}><i/>{title}</div>)}
    </div>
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
        <Work item={p}/><b>{p.name}</b><small>{p.subject}</small>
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
    {!pick&&<div className="td35-files"><FolderCheck/>已附自白书、行动轨迹和画稿</div>}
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
      <strong>08:30</strong><span>{action}</span><i/>
    </button>
  </div>;
}
function Draft({clear,erased}){
  return <Window name="妈妈" icon={MessageCircle}>
    <Bubble>妈还等你画那间豪宅呢，醒了记得发我啊。</Bubble>
    <div className="td-pending"><small>{erased?'已删除　·　未发送':'草稿　·　未发送'}</small>
      <div className="td-delete-row"><div>{erased?'':'妈，学校说还要补交一笔钱，三十万……'}<i/></div>
        {clear&&<button aria-label="删掉草稿" disabled={erased} onClick={clear}><Delete/>删掉草稿</button>}
      </div>
    </div>
  </Window>;
}

function Amount({view}) {
  const bill=view==='account'||view==='offer';
  return <Window name={view==='account'?'王警官发来的收款账号':bill?'对方发来一条消息':'通话中'} icon={bill?MessageCircle:Phone}>
    <small>{view==='budget'?'家里能凑到的数额':view==='account'?'转账金额（元）':'对方开出的金额（元）'}</small>
    <div className="td-figure">{view==='offer'&&<del>500,000</del>}<strong>{view==='tuition'?'500,000':'300,000'}</strong></div>
    {view==='account'&&<div className="td-payee"><ContactRound/>收款人 <b>陈某某（个人）</b></div>}
  </Window>;
}

function Sketch({p,item}){
  return <div className="td-sketch">
    <img src={imagePath('folio')} alt="铅笔淡彩画。半开的箱子、桌子和两条鱼一样的拖鞋，窗外只露出一角红砖楼。"/>
    {p<100&&<div className="td-hardback" style={{transform:'rotateY('+p*.94+'deg)'}}>
      <div className="td-bookcloth"/>
      <div className="td-taped-art"><Work item={item}/></div>
      <div className="td-elastic"/>
      <span className="td-page-tab"><ChevronRight/></span>
    </div>}
  </div>;
}

function CasePicture(){
  return <div className="td35-box">
    <div className="td35-bag" role="img" aria-label="打开的黄色行李箱里摆着伦敦的信纸、小狐狸封面的画本和两袋饼干"/>
    <div><Pencil/> 妈塞的饼干，挤在我的画本旁边</div>
  </div>;
}

const tracks={
  phone:{name:'刚才的通话',line:'我是林妍，你的材料我看了，我不同意你留在英国。'},
  talk:{name:'校园讲座',line:'大家好，我是林妍，今天想和同学们聊聊开学的第一天。'},
};

// No permission request or live capture. Both speakers, the recording and the
// lecture footage are fictional. Preserve subtitles when the workshop is muted.
function Recordings({muted,onHeard,next,action}){
  const phone=useRef(null), movie=useRef(null), fallback=useRef(null);
  const [selected,setSelected]=useState('talk');
  const [playing,setPlaying]=useState(null);
  const [unavailable,setUnavailable]=useState(false);
  const [still,setStill]=useState(false);
  useEffect(()=>{
    const clips=[phone.current,movie.current,fallback.current];
    return ()=>clips.forEach(c=>c?.pause());
  },[]);
  async function listen(id){
    const clip=id==='phone'?phone.current:still?fallback.current:movie.current;
    const wasPlaying=!clip.paused;
    for(const other of [phone.current,movie.current,fallback.current])other.pause();
    setSelected(id);setPlaying(null);setUnavailable(false);
    if(wasPlaying)return;
    if(clip.ended)clip.currentTime=0;
    try{await clip.play();}
    catch(e){
      if(e.name==='AbortError')return;
      if(clip===movie.current){
        setStill(true);
        try{await fallback.current.play();return;}catch{/* Keep the transcript visible. */}
      }
      setUnavailable(true);
    }
  }
  const events=id=>({muted,onPlay:()=>setPlaying(id),
    onEnded:()=>{setPlaying(null);onHeard(id);},
  });
  return <Window name="林妍　/　公开讲座与通话" icon={Video} theme="td35-compare">
    <div className={'td35-player '+(selected==='phone'?'td35-audio':'')}>
      <video ref={movie} playsInline preload="auto" src="/art/stories/td-l35-report.webm"
        aria-label="林妍在校园讲座上的录像" {...events('talk')} hidden={still||selected==='phone'} />
      {selected==='phone'&&<><span className="td35-phone"><Phone/>{playing?<Wave/>:'通话录音'}</span></>}
      <audio ref={phone} src="/art/stories/td-l35-prosecutor.wav" {...events('phone')}/>
      <audio ref={fallback} src="/art/stories/td-l35-public.wav" {...events('talk')}/>
    </div>
    <div className="td35-listen">
      {Object.entries(tracks).map(([id,t])=><button key={id} aria-pressed={selected===id} onClick={()=>listen(id)}>
        {playing===id?<Pause/>:<Play/>}{t.name}</button>)}
    </div>
    <div className="td35-transcript" aria-live="polite">{muted?'〔静音〕':unavailable?'〔字幕〕':''}{tracks[selected].line}</div>
    <button className="td35-account" onClick={()=>next()}>{action}<ChevronRight/></button>
  </Window>;
}

function Receipt({sent}){
  return <Window name={sent?'转账记录　·　模拟':'妈妈发来的确认页　·　模拟'} icon={Landmark}>
    <div className="td35-sum">¥ 300,000.00</div>
    <div className="td-payee"><ContactRound/>收款人 <b>陈某某</b></div>
    <div className="td35-state">{sent?'已转出':'等待确认'}</div>
  </Window>;
}

export function Prop({frame:f,progress,next,sound,act,acted,onHeard}){
  switch(f.view){
    case 'inbox':return <><span className="td-online"><Wifi/> 已连接网络</span><Notification mom>{momText}</Notification><Notification>{keyText}</Notification></>;
    case 'mom':return <Window name={family}><Bubble>{momText}</Bubble><Bubble mine>。</Bubble><Bubble>你还真就发个句号啊。</Bubble></Window>;
    case 'keys':return <><Window name={family}><Bubble mine>我到公寓了！收拾一下，马上画给你看。</Bubble></Window><Notification>{keyText}</Notification></>;
    case 'calendar':return <><Reminder/><Ring region="英国" pick={next}/></>;
    case 'first':return <Ring answered region="英国"/>;
    case 'hangup':return <div className="td-live"><PhoneOff/> 上海　·　通话结束</div>;
    case 'credential':return <VideoIdentity/>;
    case 'statement':return <Statement acted={acted}/>;
    case 'materials':return <Materials/>;
    case 'luggage':return <Ticket/>;
    case 'bag':return <CasePicture/>;
    case 'directory':return <Window name="上海浦东　/　公开信息" icon={Landmark}>
      <small>办公号码</small><strong>{contact}</strong>
      <button className="td-hit" onClick={()=>next()}><CardImage/><div><b>专访　王浩</b><small>两年前 · 点开专访</small></div><ChevronRight/></button>
    </Window>;
    case 'press':return <Interview name="王浩　上海浦东"/>;
    case 'prepared':case 'numbers':case 'outgoing':case 'log':
      return <Numbers time={f.time} prepared={f.view==='prepared'} out={f.view==='outgoing'} log={f.view==='log'}/>;
    case 'connected':return <Ring answered/>;
    case 'journey':return <Journey/>;
    case 'calendarOnly':return <Reminder/>;
    case 'monitor':case 'watch':return <Feeds door={f.view==='watch'} look={next}/>;
    case 'watched':return <div className="td-record"><i/> 视频连线中 <Wave/></div>;
    case 'portfolio':return <Portfolio pick={next}/>;
    case 'future':return <Plan project={f.project} pick={next}/>;
    case 'plan':case 'reject':return <Plan project={f.project} turnedIn={f.view==='reject'}/>;
    case 'ruling':return <Prosecutor answered/>;
    case 'alarm':return <Alarm on={acted?!f.on:f.on} action={f.action} toggle={act}/>;
    case 'rescue':return <Window name="王警官　/　语音" icon={Mic}><div className="td-live"><Volume2/><Wave/></div></Window>;
    case 'draft':case 'unsent':return <Draft clear={f.view==='unsent'?act:null} erased={acted}/>;
    case 'alone':return <Window name="视频连线中" icon={Video} theme="td-webcam small">
      <CardImage scene="cam" alt="视频窗里，自己的脸在电脑的冷光下。"/><span className="td-live"><i/> 电脑镜头已开启</span>
    </Window>;
    case 'eggs':return <Notification>{eggText}</Notification>;
    case 'supper':return <span className="td-online"><VideoOff/> 已结束视频</span>;
    case 'account':case 'offer':case 'budget':case 'tuition':return <Amount view={f.view}/>;
    case 'both':return <Window name="王警官"><Bubble>得先交五十万。</Bubble><Bubble mine>家里最多凑到三十万……</Bubble><Bubble>那就按三十万办吧。</Bubble></Window>;
    case 'manual':return <Dial next={next} sound={sound}/>;
    case 'tremble':return <span className="td-online"><Avatar/> 小满　·　室友</span>;
    case 'compare':return <Recordings muted={sound.muted} onHeard={onHeard} next={next} action={f.action}/>;
    case 'sent':return <Window name={family}><Bubble mine>妈，学校说要补学费，三十万，能帮我凑一下吗？</Bubble><Bubble>缴费单呢？</Bubble></Window>;
    case 'honest':return <Window name={family}><Bubble mine>妈，有人说我的卡涉案了，要交三十万才能留下来。</Bubble><div className="td-live"><Phone/> 妈妈　·　通话中 <Wave/></div></Window>;
    case 'request':return <Window name={family}><Bubble mine>代收学费　·　陈某某<br/>¥ 300,000.00</Bubble></Window>;
    case 'confirm':case 'paid':return <Receipt sent={f.view==='paid'}/>;
    case 'moreMoney':return <Window name="王警官"><Bubble>还差二十万，什么时候能补齐？</Bubble></Window>;
    case 'pause':return <Window name={family}><Bubble mine>先别转！</Bubble><Bubble>好，我等你电话。</Bubble></Window>;
    case 'honestEnd':case 'admit':return <span className="td-live"><Phone/>妈妈　·　通话中 <Wave/></span>;
    case 'missed':return <Window name="未接来电" icon={PhoneIncoming}><div className="td35-missed"><PhoneIncoming/>上海　× 4</div></Window>;
    case 'evidence':return <span className="td-live"><FolderCheck/>聊天记录和转账回单已保存</span>;
    case 'sketch':return <Sketch p={progress} item={f.project}/>;
    case 'drawing':return <Sketch p={100}/>;
    default:return null;
  }
}

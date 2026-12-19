// Immutable beat snapshots. One branch is materialized at a time. The UI never
// receives numeric deltas with its choices, only the state after a response.
export const choices = {
  1: ['他说，办案的王警官稍后会用办公电话联系我。','大概要等多久？','您说的办案人员是哪个单位的？我记一下。'],
  2: ['我和小满搜到了同一张照片。给小满回什么？','那你帮我看看，还有别的报道吗？','你只知道名字和单位，就搜到了？'],
  3: ['同一个号码，我想先问清楚是哪张卡。','让这通来电把卡的事说完。','结束来电，拨打我在官网查到的值班电话。'],
  4: ['水已经开了。他刚刚还在提醒我，不能让人进来。','溏心。能端来我房间吗？','你先吃，给我留一份就好。'],
  5: ['手指停在“三十万”上。我想先弄明白一件事。','要是没争取下来，那我交的三十万算什么？','要是我没说家里有多少，他会报多少？'],
};
const changes = {
  1:{A:[-1,-1], B:[0,1]},
  2:{A:[-1,0], B:[1,2]},
  3:{A:[-1,-1], B:[0,4]},
  4:{A:[0,1], B:[-1,-1]},
  5:{A:[-1,-1], B:[1,1]},
};
const clamp = n=>Math.max(0,Math.min(4,n));
export const contact = '021 · •••• 9876';
export const goal = '弄清这通电话，明早照常出门。';
export const source = {label:'中国驻英国大使馆 · 关于防范电信诈骗的再次提示',url:'https://gb.china-embassy.gov.cn/lsfw_137163/lsbhyxz/lstx/202507/t20250714_11670618.htm'};
export const imagePath = id=>'/art/stories/td-'+id+'.png';

// The two details are local to the form. Neither is a scored decision.
export const projects={
  fox:{id:'fox',name:'纸船上的小狐狸',subject:'绘本插画',term:'把小狐狸的雨天画成一本书',work:'画童书',piece:'小狐狸的绘本'},
  street:{id:'street',name:'伦敦雨巷',subject:'动画场景',term:'把伦敦的雨夜画成动画分镜',work:'做动画',piece:'伦敦雨夜的分镜'},
};
export const cities={shanghai:'回上海',london:'留在伦敦'};

export function story(answers={}) {
  const frames=[];
  let act=1, time='16:40', art='rainflight', pressure=3, agency=2, meters=false;
  function scene(id,view,who,line,action='继续',extra={}) {
    frames.push({id,view,who,line,action,art,time,act,meters,pressure,agency,...extra});
  }
  function ask(n,view) {
    scene('q'+n,view,'我',choices[n][0],null,{choice:n,options:choices[n].slice(1)});
    const change=changes[n][answers[n]];
    if(!change)return false;
    pressure=clamp(pressure+change[0]);
    agency=clamp(agency+change[1]);
    return true;
  }
  const me='我 · 心想', officer='王警官';
  scene('cover','cover','','','开始');
  scene('signal','inbox','我','雨水斜着往舷窗上跑。手机刚连上网，两条消息一起跳了出来。','回妈妈一个句号');
  scene('dot','mom','妈妈','你还真就发个句号啊。','回消息');
  scene('keys','keys','小满 · 室友','钥匙我留了一把在前台。别忘了明天九点开学典礼！','好滴。谢谢啦。');
  art='tinyroom';time='17:52';
  scene('flat','unpack','我','铅笔和画本放窗台上。箱子塞在床和书桌中间，盖子只能打开一半。','翻开画本');
  scene('draw','calendar',me,'先画一张画做个纪念吧！就画对面那栋楼，给妈看看。窗外还挺气派。','接听');
  art='dusk';time='18:01';
  scene('first','first','来电者','你好，我是上海浦东的民警。你今天从浦东机场出境，刚到英国，对吗？');
  scene('papers','luggage','我','对，我来这边交换。是我的出境手续有什么问题吗？');
  scene('reported','bank','来电者','有人报案说被骗了。我们查到，其中一笔钱进了你名下的银行卡。你把卡借给过别人吗？');
  scene('cancelled','bank','我','没有啊。出国前我还特意把不用的卡都注销了。哪一张？');
  scene('return','luggage','来电者','具体要问办案的人。原本要在机场拦下你，现在可能得让你回来一趟。');
  scene('summer','luggage',me,'行李条还没撕。作品集改了一个暑假，签证、房租、机票……我才刚到啊。');
  meters=true;
  if(!ask(1,'first'))return frames;
  if(answers[1]==='A')scene('volume','volume','来电者','很快。你等着接就行。','通话结束',{aside:'我把手机音量开到最大。'});
  else scene('note','note','来电者','上海浦东，王浩。','通话结束',{aside:'我翻出登机牌，把名字写在背面。'});

  time='18:05';act=2;art='search';
  scene('sms','sms','我','挂断前，他特意叮嘱我，等会儿来电话，一定先去官网对过号码再接。','自己查官网');
  scene('directory','directory','我','办公号码和短信里的一样。再搜姓名，搜到一篇两年前的采访。','打开采访');
  scene('press','press',me,'王浩。单位也对。照片里，他身后那块牌子和官网上一个样。');
  scene('askFriend','askFriend','我','小满，你能帮我搜个人吗？王浩，上海浦东。','发送');
  scene('friendPhoto','friendPhoto','小满','搜到了。他是不是戴眼镜，手里拿个蓝文件夹？');
  scene('match','match','我','你怎么知道？我还没发照片。','叠在一起看',{gesture:'match'});
  if(!ask(2,'copies'))return frames;
  if(answers[2]==='A')scene('more','more','小满','还有一篇，连照片都没换。','继续',{aside:'我松了口气，至少名字和单位都对。'});
  else scene('anyone','copies','小满','对啊。','继续',{aside:'我突然想到，刚给我打电话的人，也能这么搜。'});
  if(pressure===4){
    scene('typo','typo',me,'我想打“等一下”，连打三次都打成了“等一吓”。','放平手机，缓口气');
    pressure=3;
  }
  time='18:06';
  const prepared=agency>=3;
  if(prepared){
    scene('ready','prepared','我','我按掉来电，把刚才自己查到的办公号码输进拨号盘。对方又打了进来。');
    scene('arrows','numbers',me,'一串数字，两个按键。一个接听，一个拨出。');
  } else {
    art='dusk';
    scene('reflex','numbers','我','电话响了起来，我下意识按下接听。先听见的是对方的声音。');
    scene('wang','numbers',officer,'我是王浩。刚才有人跟你说过了吧？现在方便讲吗？');
  }
  if(!ask(3,'numbers'))return frames;
  const early=answers[3]==='B';
  const together=!early&&answers[4]==='A';
  if(!early){
    act=3;time='18:12';art='dusk';
    scene('when','connected','我','我没借过卡。您能不能先告诉我，那张卡是什么时候办的？');
    scene('ledger','connected',officer,'开卡记录还在调。整个案子涉及几个亿，钱进过你的账户。现在你是嫌疑人。');
    scene('verify','connected',officer,'你要是不放心，可以去大使馆当面问。');
    scene('distance','journey',me,'光换车就得两趟。我连去车站的路都不认识。','切回通话',{aside:'他都肯让我去问了。我把地图关了。'});
    time='18:23';
    scene('summons','luggage',officer,'上海那边要你马上回国。落地后，可能会被拘留。');
    scene('plead','calendarOnly','我','可我明天才开学……能不能让我留在这儿，把事情查清楚？');
    scene('condition','connected',officer,'我先替你问问。你找个没人的地方，把门反锁。手机和电脑开着视频，二十四小时不能断。','我反锁了门');

    time='18:41';art='watch';pressure=clamp(pressure+1);
    scene('monitor','monitor',me,'电脑对着我，手机对着门。门外突然传来一声轻响。','回头看门',{cue:'knock'});
    scene('caught','watch',officer,'你刚才往门口看什么？谁在外面？','是我室友。',{cue:'knows'});
    scene('isolate','watch',officer,'让她走。案子要保密，你爸妈也不能说。');
    time='19:16';art='bluecall';
    scene('silence','unanswered',me,'来之前我答应过妈妈，到公寓就给她打视频。现在我连个句号都不敢回。','把手机调成静音');
    scene('giveup','watched','我','我已经说了好多遍了。能不能明天再问？我真的撑不住了。');
    time='19:54';
    scene('blame','watched',officer,'你累了？上海有位奶奶，一辈子的积蓄进了你这张卡。她后来跳楼了。');
    pressure=4;
    scene('guilt','quiet',me,'我连她叫什么都不知道。可我张嘴说出来的第一句话，居然是“对不起”。');
    scene('help','watched',officer,'我信你是去读书的。这样，你写份职业规划表，我替你交给林检察官。让她看看，也许能证明你的清白。','翻出作品集');

    time='20:08';art='writeplan';
    scene('portfolio','portfolio',me,'我该怎么让她相信，来英国念书这件事，我已经盼了整整三年？','选一幅作品',{gesture:'portfolio'});
    const drawing=projects[answers.portfolio] || projects.fox;
    time='22:16';
    scene('future','future',me,'写到“毕业以后”，我停了笔。连妈妈都还没问过我，想在哪儿工作。','填写毕业计划',{project:drawing,gesture:'city'});
    const city=answers.city || 'shanghai';
    const project={...drawing,job:cities[city]+drawing.work};
    const dismissal=city==='shanghai'
      ?'你写毕业后要回上海'+drawing.work+'。那为什么现在让你回来，你就不肯了？'
      :'你自己写的，想留在伦敦'+drawing.work+'。你让我怎么相信，你出国只是为了念书？';
    time='22:32';
    scene('form','plan','我','改了三遍，两个多小时就过去了。她看了这些，总能相信我了吧。','交给王警官转发',{project});
    time='22:40';
    scene('prosecutor','prosecutor',me,'王警官发来一个名字，林妍。我搜到了这位检察官出席活动的报道。这时电话响了。','接听',{cue:'ring'});
    const prosecutor='林检察官';
    scene('reject','reject',prosecutor,'我是林妍。'+project.piece+'我看了。'+dismissal,'继续',{project});
    scene('rebut','reject','我','可我连第一节课都没上过……王警官说，写清楚就能证明我是清白的。','继续',{project});
    art='refused';
    scene('ruling','ruling',prosecutor,'我不接受你的解释。明天回上海。你不回来，我们就申请把你遣返回来。','通话结束',{cue:'return'});
    time='22:45';
    scene('alarmOff','alarm',me,'我盯着明早的闹钟。小满要是来敲门，我该怎么跟她说，我不去上学了？','关掉闹钟',{on:true});
    time='22:46';
    scene('eggs','eggs','小满','我在厨房煮面。鸡蛋要全熟还是溏心？','回小满');
    if(!ask(4,'eggs'))return frames;
    if(together){
      art='supper';
      scene('supper','supper','小满','端着呢，开门！','一起听语音',{aside:'我关了摄像头。她一手举着碗，一手还拿着锅盖。'});
    } else {
      scene('alone','alone','小满','好，放冰箱第二层。','听语音',{aside:'我不用解释了。屏幕里，自己的脸越来越小。'});
    }
    time='22:48';art=together?'listening':'after';
    scene('stay','voice',officer,'先别订机票。我再替你争取一次。','继续',{together,cue:'stay',seconds:3});
    scene('hope','rescue',officer,'我刚跟林检察官谈过。我帮你申请取保候审。要是批下来，你就能留在英国，明早照常上课。');
    // Relief shows how appealing the offer feels. The caller still controls the terms.
    pressure=clamp(pressure-2);
    scene('alarmOn','alarm',me,'他还记得我明早要上课。那一刻，我竟然觉得，只有他肯帮我了。','重新打开闹钟',{on:false});
    time='22:49';pressure=clamp(pressure+1);
    scene('voice','voice',officer,'你不是想留在英国上课吗？要办取保，得先交五十万。','继续',{together,cue:'message',seconds:4});
    scene('tuition','tuition',me,'五十万。爸妈给我留的学费和生活费，加起来都没这么多。');
    scene('budget','budget','我','我家最多也只能凑到三十万……');
    scene('offer','offer',officer,'那我帮你争取。三十万应该也可以。账户发你了。','查看消息');
    time='22:50';
    scene('parents','account',officer,'别让父母知道你涉案。就说是学校要收的钱。','打开妈妈的聊天框');
    scene('draft','draft',me,'“妈，学校要补交……”我正琢磨怎样说她才会信。等一下，我怎么在帮他骗我妈？','再看一眼收款信息');
    if(!ask(5,'account'))return frames;
    if(answers[5]==='A')scene('difference','difference','对方','先按三十万办。','继续',{aside:'我又算了一遍差额。等等，我怎么已经开始凑钱了？'});
    else scene('both','both',me,'我把两条消息放在一起。这个数，是跟着我家能凑多少变的。');
    if(together)scene('surname','account','小满','这人姓陈。刚刚跟你说话的姓什么？','继续',{aside:'小满把碗放下。'});
    else scene('fridge','account','我','陈……这是谁？','继续',{aside:'冰箱门响了一声。我把收款人那行字读出了声。'});
    time='22:51';
    scene('unsent','unsent',me,together?'小满指指我手机上的草稿。“你妈知道这笔钱给谁吗？”':'妈妈上条消息还在问，能不能看看我的房间。我差一点就把这两行字发给她了。','删掉草稿');
    const firm=agency>=2;
    scene('stop','account',me,'先不转。我连电话那头究竟是谁都没弄清楚。',firm?'挂断，保留消息':'继续');
    if(!firm){
      scene('push','connected','对方','听见了吗？你还在吗？');
      scene('cut','connected','我','听见了。我自己打过去问。','挂断，保留消息');
    }
  }
  act=4;time=early?'18:07':'22:52';
  if(!early)scene('manual','manual','我','我自己找到该单位官网，手动拨出公布的值班电话。','拨出',{gesture:'dial'});
  if(!together)art=early?'dusk':'bluecall';
  agency=4;
  scene('operator','outgoing','接线员','您好，请讲。','说明情况',{aside:early?'我退出通话记录，从自己查到的号码拨了出去。':'电话接通了。'});
  scene('explain','outgoing','我',early?'刚才有人说我涉案，可能得回国。屏幕上显示的号码跟你们的一样。我想确认一下。':'有人让我开着视频，还发了个私人账户，让我交三十万办取保。我没转。');
  scene('truth','outgoing','接线员','你遇到的是冒充警方的诈骗。来电显示可以伪造。');
  if(!early){
    scene('worry','outgoing','我','那位奶奶呢？他说是因为我的卡，她才……');
    scene('release','outgoing','接线员','那只是对方的说法，别把责任揽到自己身上。威胁你回国的人，和说要帮你的人，是一伙的。');
  }
  scene('advice','outgoing','接线员','公安机关不会这样通过电话、视频监控办案，也不会让你转账。别再接对方的电话。');
  scene('class','outgoing','我','那……我明天能去上课吧？');
  scene('answer','outgoing','接线员','这通假电话影响不了你上课。先联系一下身边的人，好吗？','结束通话');
  if(!together)art=early?'search':'after';
  pressure=clamp(pressure-1);
  scene('log','log',me,'我一直在对那串数字。现在才看见，旁边还有个小箭头。',together?'看向小满':'找小满');
  if(pressure>=2){
    scene('tremble','tremble','我','小满，你陪我坐两分钟吧。我知道是假的了，手还没停。');
    pressure=1;
    scene('sit','sit','小满','好。你坐床边，我坐箱子上。','次日清晨');
  } else {
    scene('relief','relief','我','小满，确认了，那通电话是假的。');
    scene('case','case','小满','那我能问句不相干的吗？你家这箱子到底怎么打开？','次日清晨',{together});
  }
  act=5;time='08:28';art='tinyroom';meters=false;
  if(early){
    scene('fish1','morning','小满','你昨晚八点发给我的那张画，我放大看了半天。');
    scene('fish2','morning','我','怎么样？画得不错吧。');
    scene('fish3','morning','小满','是不错。但你把我的拖鞋画成了两条咸鱼……');
  } else if(together){
    scene('lid1','morning','小满','我的锅盖呢？');
    scene('lid2','morning','我','窗台上。我昨晚拿它垫着画了会儿画。');
    scene('lid3','morning','小满','……我第一次听说有人用锅盖当画板。');
  } else {
    scene('bowl1','morning','我','你给我留的面，我早上吃了。碗洗好了。');
    scene('bowl2','morning','小满','你几点起的啊？还有时间洗碗。');
    scene('bowl3','morning','我','六点多就醒了。吃完睡不着，就画了张画。');
  }
  scene('turn','sketch','我','我穿好外套，拍下画本第一页。','翻开画本',{gesture:'page'});
  scene('drawing','drawing','我','妈，答应给你看的英国豪宅。','发给妈妈');
  scene('thought','thought','妈妈','你画的呀？我还以为第一张肯定是学校呢。');
  scene('same','thought','我','我也以为。');
  scene('desk','drawing','妈妈','桌子挺大的。够你画画了。');
  time='08:30';art='walkout';
  scene('door','door','小满','要迟到啦！快走！','和小满去上学');
  return frames;
}
export function recap(answers){
  return {
    title:'落地之后 · 08:30　准时出门',
    facts:[
      answers[3]==='B'?'你在第二通来电时自己拨出了电话。':'你在转账前停了下来，自己拨出了电话。',
      answers[3]==='B'?'你和小满查到的那张照片，来电者也能搜到。':
        answers[4]==='A'?'你关掉视频，让小满进来陪你一起核对收款人。':'你删掉了向妈妈要钱的草稿，没有把消息发出去。',
      answers[3]==='B'?'来电显示可以伪造。遇到自称公检法、要求转账的电话，立即挂断，不转账。自己查找官方联系方式，独立核实。':'他们用监视切断求助，用指控让你自责，再把“能留下”跟交钱绑在一起。挂断、停止视频，不转账，自己查官方电话核实。',
    ],
  };
}
export const newStory=()=>({index:0,answers:{},frame:story()[0]});
export function advance(s,selection) {
  const {frame,answers,index}=s;
  let chosen=answers;
  if(frame.choice){
    if(!['A','B'].includes(selection))return s;
    chosen={...answers,[frame.choice]:selection};
  } else if(frame.gesture==='portfolio'){
    if(typeof selection!=='string'||!Object.hasOwn(projects,selection))return s;
    chosen={...answers,portfolio:selection};
  } else if(frame.gesture==='city'){
    if(typeof selection!=='string'||!Object.hasOwn(cities,selection))return s;
    chosen={...answers,city:selection};
  } else if(selection!=null)return s;
  const next=story(chosen)[index+1];
  return next ? {answers:chosen,index:index+1,frame:next} : s;
}

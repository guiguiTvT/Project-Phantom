// Only the current branch is materialized. Cues, props and dialogue always travel
// together, including on a retry or when the script is read outside the player.
export const choices={
  1:['室友小满问我要吃哪种鸡蛋，煮面的水已经开了。','溏心，帮我端进来吧','帮我留一碗，你先吃'],
  2:['五十万？！爸妈给我留的学费和生活费，加起来也没这么多。','我家最多能凑三十万','这钱会交给谁？'],
  3:['上海那边天刚亮，妈还在等我发那张画。','就说学校要补学费','跟她说我接到了电话'],
  4:['王警官催我把收款账号发给妈妈，让她马上给陈某某转三十万。','问王警官，陈某某是谁？','挂断，按官网号码打给浦东警方'],
  5:['妈妈已经填好了金额，等我回话。','让妈妈转出 30 万（模拟）','先别转，我打给浦东警方'],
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


const changes={
  1:{A:[-1,2],B:[-1,-1]},
  2:{A:[1,-1],B:[0,1]},
  3:{A:[-1,-1],B:[-1,1]},
  4:{A:[1,0],B:[-1,1]},
  5:{A:[-1,-1],B:[-1,2]},
};
const step=(p,i)=>[clamp(p),clamp(i)];

export function story(answers={}){
  const frames=[];
  let act=1,time='16:40',art='rainflight',pressure=0,agency=2,objective='明早八点半，和小满一起出门';
  const at=(clock,background=art,chapter=act)=>{time=clock;art=background;act=chapter;};
  function scene(id,view,who,line,action='继续',extra={}){
    const previous=frames.at(-1);
    const {dp=0,di=0,...rest}=extra;
    [pressure,agency]=step(pressure+dp,agency+di);
    const change=[pressure-(previous?.pressure??pressure),agency-(previous?.agency??agency)];
    frames.push({id,view,who,line,action,art,time,act,objective,meters:id!=='cover',pressure,agency,change,...rest});
  }
  function ask(n,view,more={}){
    const [line,...options]=choices[n];
    scene('q'+n,view,'我',line,null,{choice:n,options,...more});
    const key=answers[n];
    if(key!=='A'&&key!=='B')return false;
    const [dp,di]=changes[n][key];
    [pressure,agency]=step(pressure+dp,agency+di);
    return true;
  }

  scene('cover','cover','我','落地之后','开始');
  scene('flight','luggage','我','我在上海读大三，作品集改了整整一个暑假，今天终于到伦敦交换了。飞机刚落地，我拿起手机……','连上网络');
  scene('signal','inbox','我','手机刚连上网，妈妈和室友小满的消息一起跳了出来。','给妈妈发个句号');
  scene('dot','mom','我','我跟妈打了个赌：要是房间的地上能摊开我的箱子，就算住上豪宅了。为了让她安心……','把房间样子画给妈妈看');
  at('17:52','tinyroom');
  scene('room','keys','我','小满也是从上海来交换的，约好明早八点半一起出门，九点是艺术学院的开学典礼。','打开行李箱');
  scene('bag','bag','我','箱子一开，门就推不开了，妈这回肯定得笑我。还好，还有能摊开画本的地方……','拿出画本');
  at('18:01','dusk',2);
  objective=goal;
  scene('draw','calendar','我','床和桌子挨得这么近，画完这两样，整间屋子就画完了……','接听来电',{dp:1});
  scene('immigration','first','来电者','你好，这里是英国移民局华语办公室，你有一份重要文件需要本人到场领取。','说我过不去',{dp:1});
  scene('accused','first','来电者','来不了就线上确认吧，你名下的手机卡涉嫌发布虚假诈骗信息，要撤销你的签证。','怎么会这样',{dp:1});
  scene('handover','first','来电者','别急，你先联系国内警方协助，我来帮你转接上海浦东公安。','转接');
  scene('officer','connected','王警官','我是上海浦东公安分局的王浩，我们在查一起 308 万的诈骗案，查到了你名下的一张银行卡。','记下警官的名字');
  scene('redial','hangup','王警官','你要是不放心，先上官网查一下我们值班室的电话，我待会儿就用那个号码打给你。','查官网确认信息',{aside:'通话已挂断……'});
  at('18:04','search');
  scene('lookup','directory','我','我上官网查到了浦东的办公电话，还搜到一篇王浩的专访。','点开专访',{di:1});
  scene('press','press','我','两年前的报道里就有他，单位是浦东公安分局。','看新来电',{dp:-1,di:-1});
  at('18:06','dusk');
  scene('ringBack','prepared','我','号码一位都没差，电话还在响。','接起来，问是哪张银行卡',{cue:'ring',dp:1});
  scene('pickup','numbers','我','王警官，您说的是哪张银行卡？我这学期的学费不会被转走了吧？','继续',{di:1});
  scene('deposit','connected','王警官','别急，你的学费没动，我们查的是别人打进你卡里的一笔钱。','继续',{dp:-1});
  scene('lastDigits','connected','我','有人给我转过钱？您说个尾号吧，我现在就能查。');
  scene('videoCall','connected','王警官','尾号得等核实完身份才能说，你接一下视频，我先把我的证件给你看。','接通视频',{di:-1});
  scene('credential','credential','我','他把警官证凑到镜头前，王浩，警号 021587，照片跟刚才那篇专访里的一样。','问那笔钱是哪天转的',{di:-1});
  scene('detain','connected','王警官','流水待会儿再核对。你现在是嫌疑人，本来在浦东机场就该把你拦下的！','那我现在怎么办？',{dp:1});
  scene('return','connected','王警官','你得马上回上海，落地以后可能先拘留，信不过我可以去中国大使馆核实。','查去使馆的路',{dp:1});
  scene('journey','journey','我','倒两趟车，到了天都黑了。他连大使馆都敢让我去问，应该没弄错吧？','说太晚了，现在去不了',{dp:-1});
  scene('rent','calendarOnly','我','半年的房租全交了，我连学校长什么样都没见过，能不能让我一边上学一边配合调查？','听他怎么说',{dp:1});
  scene('isolate','connected','王警官','我帮你跟检察官申请一下，先锁好门，去订个酒店住，别跟家里说，也别上网查，这案子现在是机密。','把门反锁',{dp:-1});
  at('18:23','watch',3);
  objective='争取留在英国，明早去上课';
  scene('watchOrder','alone','王警官','电脑对着脸，手机对着门，等通知的这二十四小时，两边的视频都不能断。','把手机转向房门');
  scene('monitor','monitor','我','门外有人敲了两下，我下意识往那边瞟了一眼。','查看门口',{cue:'knock'});
  scene('caught','watch','王警官','你刚往门口看什么？谁在外面？','看小满的消息',{cue:'l35-warning',dp:1});
  at('18:35');
  if(!ask(1,'eggs'))return frames;
  const together=answers[1]==='A';
  if(together){
    at('18:36','supper');
    scene('openDoor','supper','我','我先关了视频，把箱子往床底下踢了踢，给小满开了门。','让她坐在身边');
    scene('stay','tremble','小满','哎，你手怎么冰成这样？谁打来的电话？开免提，我来听听看。','打开免提',{dp:-1,di:1});
  }else{
    scene('noDoor','watched','我','我打了个“谢谢”，又赶紧把手机摆回去，镜头里只剩那扇门。');
  }
  at('19:54',together?'listening':'bluecall');
  scene('wear','quiet','我',pressure>=3?'他盯了我一个多小时，连倒杯水都要问，我实在撑不住了。':'他追问了好几遍谁进来了，小满坐在我旁边，一口面都没动。','能不能明天再说？');
  scene('guilt',together?'connected':'watched','王警官','上海有个奶奶，因为你，她孙女上学的钱被骗光了，那还是孩子爸妈出车祸的保险金，她受不了，直接跳楼了。','……',{dp:1});
  scene('sorry',together?'tremble':'quiet','我',together?'我一遍遍说对不起，小满把手机递到我眼前。':'我连她叫什么都不知道，却怕自己真的害死了一位奶奶，嘴里一直在跟他说对不起。','听他说下去',together?{aside:'小满打了一行字「他给你看过那个奶奶的交易记录吗？」'}:{});
  scene('protest',together?'tremble':'quiet','我','我根本没干过这件事，凭什么要我配合？','等他的反应');
  scene('threat',together?'connected':'watched','王警官','你这是什么态度，还有没有良心？要不要看看她摔下来的视频？','……');
  scene('apology','statement','王警官','先对着镜头给家属录一段道歉视频，再手写「我自愿配合调查」，核验笔迹。','录视频，手写');
  scene('explain','materials','王警官','我信你，可林妍检察官得看材料：写份自白书、整理行动轨迹，再填份职业规划，好确认你以后的方向。','打开职业规划表',{dp:-1});
  at('20:08','writeplan');
  scene('portfolio','portfolio','我','这两张都是我作品集里的画，哪张更能让她相信我真是来上学的？','选一幅画',{gesture:'portfolio',di:1});
  const piece=projects[answers.portfolio]||projects.fox;
  const project={...piece,job:(cities[answers.city]||cities.shanghai)+piece.work};
  scene('future','future','我','毕业以后想去哪儿？这事我连我妈都没说过。','写下打算',{gesture:'city',project:piece});
  at('22:16');
  scene('sendPlan','plan','我','自白书和行动轨迹改了两个钟头，连《'+piece.name+'》的草稿都附上了。','交给王警官',{project,dp:-1});
  at('22:18','refused');
  scene('read','reject','我','那边刚显示“已读”，一个陌生号码就打了进来。','接听陌生来电',{cue:'ring',project,dp:1});
  scene('ruling','ruling','林检察官','我是林妍，你的材料我看了，我不同意你留在英国。','可我写了……',{cue:'l35-prosecutor',dp:1,di:-1});
  scene('twist','reject','林检察官',answers.city==='london'
    ?'你自己写的，毕业了还想留在伦敦'+piece.work+'，那我怎么知道你还会回来？'
    :'你自己写的，迟早要回上海'+piece.work+'，那你现在为什么不肯回？','我明天才开学',{project,dp:1});
  scene('rejected','ruling','林检察官','没什么好商量的，今晚就订回国的机票，不然等着被遣返吧。','打开明早的闹钟',{di:-1,dp:1});
  scene('alarmOff','alarm','我','我还跟小满说，上课要坐第一排，给老师看看我画的《'+piece.name+'》。','关掉闹钟',{on:true});
  at('22:31',together?'listening':'bluecall');
  scene('chance','rescue','王警官','先别订机票，我刚才又找她谈了一次。','听下一条语音',{cue:'l35-chance',dp:-1});
  scene('promise','rescue','王警官','申请取保候审，如果批下来了，你就能留下来上课。','拿起手机',{cue:'l35-promise',dp:-1});
  scene('alarmOn','alarm','我','说不定明天还能去上课。','重新定到八点半',{on:false});
  objective='弄清楚这笔钱要交给谁';
  scene('fee','tuition','王警官','你不是想留在英国上课吗？要办取保候审，得先交五十万保证金。','……',{cue:'message',dp:1});
  if(!ask(2,'tuition'))return frames;
  if(answers[2]==='B'){
    scene('deflect','connected','王警官',together?'别让你室友再插话了，先告诉我家里能出多少，我才好替你争取。':'我会把账户发给你，先告诉我家里能出多少，我才好替你争取。','算算家里还剩多少');
    scene('budget','budget','我','连下学期的钱都拿出来，顶多三十万。','等他回话',{dp:1});
  }else{
    scene('plead','budget','我','三十万得把我明年的学费都拿出来了，您再帮我说说行吗？','等他回话');
  }
  at('22:37');
  scene('bargain','offer','王警官','那就按三十万办吧，剩下的我去跟她讲。','看一眼金额',{dp:-1});
  scene('doubt','both','我',together&&answers[2]==='B'?'他刚才连电话都没挂，什么时候去跟林妍商量的？':'我松了口气，过了几秒才想起来，这个钱也能讲价吗？','问怎么跟家里说',{di:1});
  scene('lie','rescue','王警官','你就说学校临时要补学费，家里一听你出事，买张票把你接回去，前面就白忙了。','打开和妈妈的聊天',{dp:1});
  at('22:46',together?'listening':'after');
  if(!ask(3,'draft'))return frames;
  const confided=answers[3]==='B';
  if(confided){
    scene('erase','unsent','我','妈连我的课表都存了，哪天交学费，她比我还清楚。','删掉草稿');
    scene('truth','honest','妈妈','我开着电话呢，你慢慢说，刚才那位检察官叫什么？','搜林妍的名字',{di:1});
  }else{
    scene('sent','sent','妈妈','怎么突然要这么多？我找你爸凑一凑，学校的缴费单发来看看。','找缴费凭据');
    scene('lookupLin','rescue','我','哪有什么缴费单，我想找段林妍的采访，让妈看看钱是交给谁的。','点开一段讲座');
  }
  at('22:51',together?'listening':'after');
  scene('compare','compare','我',(together?'':'趁挪开镜头的空当，')+'我搜到了林妍的公开讲座，手机里还留着刚才的通话录音。','看王警官发来的账号');
  scene('payee','account','我',confided||together?'取保的钱，怎么要转进一个人的银行卡？':'陈某某？我翻了半天聊天记录，之前压根没提过这个人。','接着听王警官说',together?{di:1,aside:'小满指着屏幕问我　你认识这个人吗？'}:{});
  at('22:53',together?'listening':'bluecall');
  let outcome='clear',checkpoint=0;
  const held=agency>=2||pressure<3;
  if(!ask(4,'account'))return frames;
  if(answers[4]==='A'){
    scene('push','rescue','王警官',held?'陈某某是经手这笔钱的人，你让家里照着账号转就行。':'你还要问到什么时候？今晚钱不到，明天你就得回国！');
    if(held){
      scene('refuse','account','我',confided?'我问他陈某某是谁，他连人家在哪儿工作都没说，我得找浦东警方问清楚。':'我没把账号发给妈，小满陪我打开了浦东公安的官网。','挂断，查值班电话',{di:1,dp:-1});
    }else{
      at('23:08','after');
      scene('forward','request','我','一听说要回国，我就把账号发给了妈，还骗她说陈某某是帮学校收学费的。','看妈妈的回复');
      scene('hesitate','confirm','我','妈填好金额时，我鬼使神差地问了句「不会是骗人的吧？」','等他的反应');
      scene('threaten','rescue','王警官','你这是什么意思？质疑中国警方？这案子我们不帮你了！','……');
      if(!ask(5,'confirm'))return frames;
      if(answers[5]==='A'){
        outcome='lost';checkpoint=5;
        scene('paid','paid','妈妈','转好了，你明天记得跟学校要收据啊。','等王警官的回信');
        scene('moreMoney','moreMoney','王警官','林检察官没批，还差二十万，你再想想办法。','关掉连线，打给妈妈',{dp:1});
        scene('helpBank','honestEnd','我','妈，赶紧打给银行，看能不能拦住这三十万，根本就没什么学费……','把实情告诉妈妈',{di:2});
        scene('realTalk','honestEnd','妈妈','别一个人扛着，我给银行打电话，你去找小满，咱们一起报警。','和小满联系当地警方',{dp:-1});
        at('23:26','supper',4);
        objective='留好记录，先陪在彼此身边';
        scene('support','evidence','我','妈妈已经联系了转账的银行，我和小满把聊天记录、转账回单都交给了当地警方。','收下战报',{last:true,outcome,checkpoint,di:1});
        return frames;
      }
      scene('stop','pause','我','妈，先别转，我打给浦东警方问问，这三十万到底怎么回事。','挂断，查值班电话');
    }
  }else{
    scene('stop','pause','我',!together&&!confided?'我挂了王警官的电话，手还在抖，赶紧给妈发了句“先别转”。':'我挂了王警官的电话，让妈先别转钱，等我问完浦东警方再说。','打开拨号盘');
  }
  // Remember the situation before the independent call lifts the pressure.
  if(!confided||agency<3||(pressure>=3&&answers[2]==='A'&&!together)){
    outcome='close';
    checkpoint=!confided?3:4;
  }

  const late=!held&&answers[4]==='A'&&answers[5]==='B';
  at(late?'23:09':'22:55',together?'listening':'after',4);
  objective='向浦东警方核实来电';
  scene('dial','manual','我','我打开浦东公安官网，照着上面的值班电话拨了过去。','拨出',{gesture:'dial'});
  scene('checkCall','outgoing','我','您好，有个自称王警官的人，让我交三十万办取保，是你们打的电话吗？','听接线员回复',{di:1});
  scene('operator','outgoing','接线员','别转钱，我们值班室没给你打过电话，也不会让你给个人账户汇款。','打开通话记录',{dp:-1});
  scene('numberCheck','log','我','可刚才的来电显示也是你们值班室的号码，这是怎么回事？','听接线员解释');
  scene('explainNumber','outgoing','接线员','来电显示可以伪造，你刚才照着官网的号码自己拨过来，才打到了我们值班室。','还有一件事',{dp:-1,di:1});
  scene('release','quiet','我','我才敢问出口，那个奶奶呢？','听他最后说了什么');
  scene('answer','quiet','接线员','那是对方说给你听的，你没见过那笔钱，别把这件事往自己身上揽。','把经过告诉妈妈',{dp:-1});
  at(late?'23:16':'23:01',together?'listening':'after');
  scene('bombard','missed','我','刚挂断，他们就换着号码打过来，我把通话记录和聊天都留了下来。','保存记录，静音',{cue:'ring',dp:1});
  scene('reunite',!confided?'admit':'honestEnd','我',!confided?'妈，对不起，学校没让交钱，我是怕你听说我要被抓，真把我接回去。':'妈，其实他说能让我留下来的时候，我特别想信他。','等妈妈说话');
  scene('mum','honestEnd','妈妈','换我是你，我也怕啊，先把饭吃了好不好？','去厨房',{dp:-1});
  at(late?'23:25':'23:10','supper');
  scene('dinner','quiet','小满',together?'咱俩的面都坨了，我再下一锅，你帮我拿两个鸡蛋。':'面凉了，我给你重新下，鸡蛋还要吗？','把手机放到一边',{cue:'fridge'});
  at('08:28','tinyroom');
  objective='八点半，和小满一起去上学';
  scene('turn','sketch','我',outcome==='clear'?'第二天早上，我把画本摊在箱子上，给妈画完了那间“豪宅”。':'早上醒得早，我把昨天没画完的房间又添了几笔。','翻开画本',{gesture:'page',project:piece});
  scene('drawing','drawing','我','妈，说好的英国豪宅，箱子一开，连门都省得锁了。','发给妈妈');
  scene('desk','drawing','妈妈','桌子挺大的，够你画画了。','背上书包');
  at('08:30','walkout');
  scene('door','door','小满','要迟到啦，快走！','和小满去上学',{last:true,outcome,checkpoint});
  return frames;
}

const issue=(step,action,consequence,fix)=>({step,action,consequence,fix});
export function recap(answers){
  const frames=story(answers);
  const {outcome,checkpoint}=frames.at(-1);
  if(!outcome)return null;
  const together=answers[1]==='A', lied=answers[3]==='A';
  const issues=[];
  if(outcome==='lost'||(outcome==='close'&&lied&&!together)){
    issues.push(issue(0,'照来电要求独自开着视频','房门一关，身边没人听到对方怎样催你','结束视频，找信任的人陪你核实'));
  }
  if(outcome!=='clear'&&lied){
    issues.push(issue(1,'把取保金说成补交学费','妈妈没机会核实真正的用途','告诉家人来电的原话，暂不汇款'));
  }
  if(outcome==='lost'){
    issues.push(issue(2,'让妈妈向私人账户转了三十万','钱转走以后，对方又追要二十万','立刻联系转账银行，留好证据并报警'));
  }
  if(outcome==='close'&&!issues.length){
    issues.push(issue(1,'在催促下说出了家里最多能拿出多少钱','他按这个数改了价，又用回国催你决定','先结束通话，另外查官方联系方式'));
  }
  const facts=outcome==='lost'?[
    '三十万已经转出，对方又追要二十万。',
    '你联系了银行，也和小满报了警，款项仍待追查。',
    '他先用未经证实的伤亡消息让你自责，再让你花钱买一个留下的机会。已转款要立即联系银行，保留证据并报警。',
  ]:[
    frames.some(f=>f.choice===5)?'妈妈按下确认前，你叫停了这笔转账。':lied?'你说是补学费，妈妈差点替你付了三十万。':'你删掉了那句“学校要补学费”，把电话的事告诉了妈妈，家里没转钱。',
    together?'你给小满开了门，身边多了一个能一起听的人。':answers[2]==='B'?'你问钱交给谁，他却只打听家里能凑多少。':'你报出三十万，五十万的要求就跟着变了。',
    '“检察官”逼你订回国机票，王警官再把留下来的机会开价五十万。先关视频，和家人一起打官方电话核实。',
  ];
  return {title:({clear:'识破脱身 · 八点半，出门',close:'惊险止损 · 钱没转出去',lost:'落入圈套 · 先找人帮忙'})[outcome],facts,issues,checkpoint,outcome};
}

export const newStory=()=>({index:0,answers:{},frame:story()[0]});
export function advance(s,selection) {
  const {frame,answers,index}=s;
  if(selection?.retry){
    const n=selection.retry;
    if(!frame.last||!story(answers).some(f=>f.choice===n))return s;
    const fresh={...answers};
    // The form sits between the knock at the door and the first demand for money.
    if(n===1){delete fresh.portfolio;delete fresh.city;}
    for(const key of Object.keys(choices))if(Number(key)>=n)delete fresh[key];
    const frames=story(fresh);
    return {answers:fresh,index:frames.length-1,frame:frames.at(-1)};
  }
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

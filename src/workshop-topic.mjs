// Refine broad category matches with specific mechanisms. Online searches
// use fixed public topic labels rather than the author's text.
const signals = [
  ['class-fee', /家长群.{0,32}(?:班主任|缴|交|收|校服)|校服费|班主任.{0,12}(?:费|收钱)|班群.{0,12}(?:费|缴款)/],
  ['cashback', /刷单|返利|点赞.{0,10}(?:钱|佣金|垫付)|垫钱.{0,8}(?:做任务|返现)/],
  ['boss', /(?:供应商|财务|会计|经理|合同)[\s\S]{0,75}(?:收款(?:账户|人|方|户名)|更换账户|换了账号|付货款)|(?:经理|总监|领导|老板|供应商).{0,24}(?:收款|换户|改户|付款|转款|打款|账户)/],
  ['campus-loan', /培训贷|学费分期/],
  ['job', /求职|实习|面试|录用|应聘|入职|招工|招聘/],
  ['ai-voice', /拟声|声音克隆|合成声音|语音.{0,12}(?:借钱|像|一模一样)/],
  ['ai-face', /换脸|深伪|合成视频/],
  ['police', /公检法|涉嫌.{0,8}(?:犯罪|洗钱|诈骗)|取保候审|涉案/],
  ['refund', /退款|假客服|冒充客服|订单理赔/],
  ['package', /快递|包裹.{0,5}(?:丢|赔|遗失|破损)/],
  ['game-skin', /(?:皮肤|装备).{0,5}(?:免费|赠送)|(?:免费|送|领).{0,5}皮肤/],
  ['share-screen', /共享屏幕|屏幕共享|远程协助/],
  ['airline', /航班|机票|退改签/],
];

export function workshopTopic(text){
  const isTicket=/(?:演唱会|音乐节|演出).{0,24}票|抢票|(?:演出|转让|原价|二手|求购)门票|买不到票|票.{0,18}(?:演唱会|音乐节|演出)/.test(text);
  const isFlow=/流水|多(?:转|打|汇|收).{0,8}(?:钱|万|千)|代收代付|刷回去/.test(text);
  const specific=isTicket?'fake-shop':isFlow&&/贷款|借款|放款/.test(text)?'loan':
    signals.find(([,pattern])=>pattern.test(text))?.[0];
  return {isTicket,isFlow,specific};
}

export function isTeachingBrief(text){
  if(/(?:给|向|面向|教|让|为).{0,16}(?:讲|科普|识别|防范|演练|学习|演示|了解|做一|宣传)|(?:班会|课堂|班主任|老师|辅导员).{0,18}(?:讲解|讲讲|科普|演练|学生讲)|(?:讲解|讲讲|科普).{0,18}(?:骗|套路)/.test(text))return true;
  // A bare topic or a short explanation is also a brief. Keep personal
  // accounts intact, even if the narrator already knows it was a scam.
  const topic=text.trim();
  if(topic.length>120||/我|本人|亲历/.test(topic))return false;
  return /诈骗|骗局|骗术|骗取|骗子|冒充|诱骗|诱导|骗走|骗钱|陷阱|刷单返利|杀猪盘/.test(topic);
}

export function workshopAudience(text,inferred){
  if(isTeachingBrief(text)){
    const group=text.match(/(?:给|向|面向|教|让|为)(.{1,14}?)(?:讲|科普|识别|防范|演练|学习|演示|了解|做一|宣传)/)?.[1]||text;
    if(/家长/.test(group))return '家长和孩子';
    if(/大学|高校|大[一二三四]/.test(group))return '大学生';
    if(/中学|高中|初中|初[一二三]|高[一二三]/.test(group))return '中学生';
    if(/小学/.test(group))return '小学生';
    if(/财务|会计|员工/.test(group))return '企业员工';
    if(/老人|老年/.test(group))return '老年人';
  }
  if(/家长群|给.{0,8}家长/.test(text))return '家长和孩子';
  if(/(?:财务|会计|经理).*(?:付款|收款|供应商|货款)/.test(text)&&!/(?:学生|家庭|家长|社区)/.test(text))return '企业员工';
  return inferred;
}

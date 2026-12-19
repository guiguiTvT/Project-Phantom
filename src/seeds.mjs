export const seedAlerts = [
  { id:'wh-flow', title:'贷款前要先“包装流水”？', caseId:'loan', date:'2026-11-23', source:'武汉市公安局',
    summary:'有人以提高贷款额度为由，要求借款人配合异常交易。申请贷款请走正规渠道，别把银行卡借给他人。',
    url:'https://gaj.wuhan.gov.cn/jmzx/jfts/202611/t20261123_2883529.html' },
  { id:'wh-school', title:'开学季，留意这些游戏私信', caseId:'game-skin', date:'2026-09-04', source:'武汉市公安局',
    summary:'陌生人用游戏赠品吸引学生，又制造紧张气氛。先退出私聊，和家长一起去游戏内查活动。',
    url:'https://gaj.wuhan.gov.cn/jmzx/jfts/202609/t20260904_2843621.html' },
  { id:'wh-task', title:'到账的小额返利，能证明兼职靠谱吗？', caseId:'cashback', date:'2026-08-31', source:'武汉市公安局',
    summary:'前几笔小额回款让人放松警惕。一旦任务要求自己先垫钱，就应停下来，保留沟通和交易记录。',
    url:'https://gaj.wuhan.gov.cn/jmzx/jqfb/202608/t20260831_2840868.html' },
  { id:'bj-call', title:'一通视频来电，声称你“涉案”', caseId:'police', date:'2025-09-25', source:'北京市公安局',
    summary:'来电能说出个人信息，也不能证明身份。先中止通话，再通过公开警务渠道求证。',
    url:'https://gaj.beijing.gov.cn/xxfb/jwbd/202509/t20250925_4210718.html' },
];

// The public notice is linked separately from the fictional activity.
export const seedScenes = {
  'wh-flow':{ templateId:'chat', story:{
    intro:'我和室友开的印花店接到了母校的订单。七点前买布，还差八千。周哥说可以帮我办笔贷款。',
    sender:'周哥',line:'布料店肯不肯让你们收了货款再给钱？',followUp:'我只负责牵线，要先看你们的订单。',
    caption:'银行收支明细',comparison:'在汽配店刷卡退回多打的钱',warning:'刷出去的是一笔新的消费',
    mistake:'刷卡把被骗款转给了另一家商户，卡里的八千也不属于你。',
    clue1:'没签合同先收到个人转账',clue2:'要在无关商户的刷卡机上退款',
  } },
  'wh-school':{ templateId:'clues', story:{
    intro:'开学后，游戏好友发来一张限量外观的赠送海报。游戏公告里却没有这场活动。',
    sender:'活动联络员',caption:'限定外观海报',comparison:'去站外登录',
    clue1:'这场活动只出现在陌生私信中',clue2:'领取礼物还要提供账号口令',
    mistake:'在陌生页面填写口令可能失去游戏账号和道具。',
  } },
  'wh-task':{ templateId:'chat', story:{
    intro:'第一笔兼职报酬真的到账了。群助理发来第二个任务，金额比刚才大得多。',
    sender:'兼职群助理',line:'第一笔收到了吧？你现在能接进阶任务了。',followUp:'不用找招聘平台，群里的人都是这样做的。',
    caption:'进阶任务单',comparison:'先垫款才能结算',warning:'下一笔垫付等待确认',
    mistake:'前一笔返利可能只是诱饵，后续垫付款可能无法取回。',
  } },
  'bj-call':{ templateId:'transfer', story:{
    intro:'一通视频来电说你卷入了案件。画面中的人说出了你的部分个人信息，要求保密。',
    caption:'资金核查通知',sender:'视频办案人员',warning:'对方要求视频中核查账户',comparison:'转入所谓安全账户',
    mistake:'转入所谓安全账户的钱可能直接进入冒名者控制的账户。',
  } },
};

// A single, optional interaction uses the evidence already seen. It cannot
// choose a branch, change the meters, or introduce a second storyline.
export function workshopActivity({template,scene},book) {
  const {beats,script}=book;
  const [first,change,last]=beats;
  const sender=script.sender;
  const clues=beats.map(b=>({title:b.prop.front,detail:b.setup,line:b.press}));
  const text=clues.map(c=>c.detail).join(' ');
  const groupChange=/群/.test(text)&&/合同/.test(text)&&/收款账户|换户/.test(text)&&/电话|号码/.test(text);
  const request=groupChange?'更换收款账户':last.prop.front;
  const channel=groupChange?'合同原联系人':scene.channel;
  const object=first.prop.front;
  const data={...scene,object,request,sender,channel,clues};
  let instruction=template.action;
  if(template.id==='chat'){
    instruction='在手机里展开对方发来的消息，回看前后说法。';
  }else if(template.id==='clues'){
    data.marks=scene.marks.map((m,i)=>({...m,...[
      {name:change.prop.front,detail:change.setup},{name:last.prop.front,detail:last.setup},
      {name:'收到时间',detail:'这段对话发生在 '+book.time+'。'},
      {name:'所在地点',detail:'我收到消息时在'+book.place+'。'},
    ][i]}));
    instruction='在画面里找出两条与对方要求直接相关的线索。';
  }else if(template.id==='evidence'){
    const same=(k,v)=>[k,v,v];
    const letter=groupChange&&last.setup.match(/变更函|确认函/)?.[0];
    // Only compare information that is already visible in this playthrough.
    data.fields=groupChange ? [
      same('业务','货款结算'),same('交易方','供应商'),
      ['收款','合同上的账户',letter?'函上的新账户':'群里发的新账户'],
      ['回电','合同上的电话',letter?'函上留的电话':'群里发的号码'],
      /金额/.test(text)&&/交货日/.test(text)?same('交货日','原定交货日'):same('依据','采购合同'),same('状态','待付款'),
    ] : [
      same('事项',object),same('时间',book.time),same('地点',book.place),
      ['渠道',channel,sender],['依据','已有记录','对方说法'],same('待核对',request),
    ];
    data.headings=groupChange?['原合同记录',letter?'群里的'+letter:'工作群消息']:['独立核对','对方提供'];
    instruction='对照左侧记录，在右边标出所有不同的项目，再提交。';
  }else if(template.id==='roles'){
    data.statements=clues.map((c,i)=>({
      id:['identity','event','process'][i],speaker:['第一条消息','随后收到','最后一条'][i],
      claim:c.line,record:c.detail,tip:'回看「'+c.title+'」对应的原话。',
    }));
    instruction='把对方的三句话和当时看到的线索一一连起来。';
  }else if(template.id==='transfer'){
    data.warning=groupChange?'仅凭新群消息更换收款账户':'未经核实就同意「'+sender+'」的要求';
    instruction='判断六项模拟请求，拦截有风险的操作。';
  }
  return {kind:'board',action:template.id,step:0,question:template.name,instruction,activityScene:data};
}

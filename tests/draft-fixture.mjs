import { flowAlert } from '../src/flow-alert.mjs';

// Canonical three-round draft fixture. Never passed as the workshop example.
const {script:sample}=flowAlert;
const [trust,pressure,crisis]=sample.rounds.map(r=>({
  setup:r.setup,press:r.press,thought:r.thought,
  yield:{label:r.yield.label,reply:r.yield.reply},check:{label:r.check.label,reply:r.check.reply},
  tense:r.tense,mixed:r.mixed,firm:r.firm,consequence:r.consequence,
}));
export const writingExample={
  caseId:'loan',templateId:'chat',audience:'公众',
  outline:{daily:'我是印花店合伙人，急着筹钱买布。',hook:'商户群的熟客提出帮忙。',trust:'从照片认出自己店印的黄猫书包，我放下了戒心。',
    pressure:'我收到比谈好的多两万的转账，他说那是别人的工资。',crisis:'赶在送货前，他想让我向无关商户刷卡。',reveal:'民警确认整笔两万八都是陈女士的被骗款，刷卡会把钱转给另一个商户。'},
  script:{...sample,rounds:{trust,pressure,crisis}},
};

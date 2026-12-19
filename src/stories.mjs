import { bronze } from './chapters-bronze.mjs';
import { silver } from './chapters-silver.mjs';
import { gold } from './chapters-gold.mjs';
import { diamond } from './chapters-diamond.mjs';
import { CASE_BY_ID } from './data.mjs';
import { defaultFormat } from './micro.mjs';

export const chapters=Object.fromEntries(Object.entries({...bronze,...silver,...gold,...diamond}).map(([id,book])=>{
  const card=CASE_BY_ID[id];
  return [id,{...book,format:defaultFormat(id),label:'互动故事',flags:card.flags,steps:card.steps,
    flow:[book.goal,book.beats.filter(b=>b.kind&&b.action).map(b=>b.action).join('，'),card.steps[1]]}];
}));

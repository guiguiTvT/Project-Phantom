import React, { useState } from 'react';
import { Star } from 'lucide-react';
import { Button, readLocal, writeLocal } from './ui.jsx';
import { restoreProfile, reward } from './micro.mjs';

const storeKey = 'fraud.progress.v2';
export function getProfile() {
  const saved=readLocal(storeKey, {});
  const profile=restoreProfile(saved);
  if(saved?.points!==undefined || profile.history.some((_,i)=>saved.history[i].points!==undefined))
    writeLocal(storeKey,profile);
  return profile;
}

export function settle(game, mistakes, id) {
  const result = reward(getProfile(), game, mistakes, id);
  writeLocal(storeKey, result.profile);
  if (getProfile().history[0]?.id !== id) {
    result.profile.errors = result.profile.errors.map(item => ({ ...item, image:undefined }));
    writeLocal(storeKey, result.profile);
  }
  const collection = readLocal('fraud.collection', []);
  writeLocal('fraud.collection', [...new Set([...collection, game.case.id])]);
  return result;
}

export function Stars({ value, size = 19 }) {
  return <span className="ms-stars" aria-label={value + ' 星'}>
    {[1,2,3].map(n => <Star key={n} size={size} fill={n <= value ? '#ffcf47' : 'transparent'}
      color={n <= value ? '#b97708' : '#a5afc5'} strokeWidth={1.7} />)}
  </span>;
}

function loadImage(src) {
  return new Promise((resolve,reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

// Use the same case notes and decisions as the scrollable end screen.
async function makePoster(game, qr, report) {
  const canvas = document.createElement('canvas');
  canvas.width = 900;
  const ctx = canvas.getContext('2d');
  const card = game.case;
  let custom;
  if (game.scene?.artId) {
    try { custom=await loadImage('/api/images/'+game.scene.artId); } catch { /* Fall back to the original case illustration. */ }
  }
  const art = custom || await loadImage(card.art !== null ? '/art/case-panels.webp' : '/art/cases/' + card.id + '.webp');
  const face = ' "Microsoft YaHei UI", "PingFang SC", sans-serif';
  const ink = '#13203d', blue = '#1947b9';
  const rows = [];
  const replays = [];
  let cursor = 620;
  function add(value,size=30,bold=false,color=ink,width=764) {
    ctx.font = (bold ? 'bold ' : '') + size + 'px' + face;
    let line = '';
    function lineBreak() {
      rows.push({ text:line, y:cursor, font:ctx.font, color });
      cursor += size * 1.48;
      line = '';
    }
    for (const character of value) {
      if (ctx.measureText(line + character).width > width) lineBreak();
      line += character;
    }
    lineBreak();
    cursor += 8;
  }
  add(report ? '反诈游戏工坊 · 案件复盘' : game.name,44,true,blue);
  if (report) {
    add([game.book?.title||game.episode?.title,card.name,'★'.repeat(report.stars)].filter(Boolean).join('  ·  '),32,true);
    if(report.review){
      const {headline,highlights,risks,methods}=report.review;
      add(headline,32,true,blue);
      if(!highlights.length)add(report.review.quote,28);
      for(const [rows,heading,color] of [[highlights,'你做到了',blue],[risks,'这几步有风险','#a13420']]){
        if(rows.length)add(heading,30,true,color);
        for(const row of rows){
          add(row.act||'你选了「'+row.label+'」',29,true);
          add(row.note,27);
          if(row.risk&&row.tip)add(row.tip,26,true,blue);
        }
      }
      add('案件复盘',33,true);
      for(const [label,text,motive] of methods){
        add(label,30,true,blue);add(text,28);
        if(motive)add(motive,27);
      }
      if(report.review.decisions.length)add('我的选择',32,true);
      report.review.decisions.forEach(row=>{
        add(row.label,29,true,row.risk?'#a13420':blue);
        add(row.note,27);
      });
    }
    for (const issue of report.mistakes.filter(item=>!report.review||item.image)) {
      cursor += 18;
      add('第 ' + (issue.step + 1) + ' 步  ' + issue.action,29,true,'#a13420');
      if (issue.image) {
        const replay = await loadImage(issue.image).catch(()=>null);
        if (replay) {
          const scale=Math.min(700/replay.width,310/replay.height);
          replays.push({replay,y:cursor,width:replay.width*scale,height:replay.height*scale});
          cursor+=replay.height*scale+19;
        }
      }
      add(issue.consequence,27);
      add('下次试试  ' + issue.fix,28,true,blue);
    }
    if (!report.review&&!report.mistakes.length) add('先停下来，自己查联系方式再核实。');
  } else add(game.rounds[0].context);
  cursor += 20;
  add('防骗提醒',33,true);
  if(report?.review){
    for(const [name,text] of report.review.protection){
      add(name,29,true,blue);add(text,28);
    }
  }else card.steps.forEach((step,index)=>add((index+1)+'.  '+step,28));
  cursor += 25;
  add('来源  ' + game.source.label,22,false,'#535e71',qr ? 530 : 764);
  if (qr) add('扫码体验这局游戏',30,true,blue,470);
  canvas.height = Math.ceil(cursor + (qr ? 170 : 65));
  ctx.fillStyle = '#fffcf4';
  ctx.fillRect(0,0,900,canvas.height);
  ctx.fillStyle = blue;
  ctx.fillRect(0,0,900,570);
  ctx.fillStyle = '#c8f75c';
  ctx.font = 'bold 37px' + face;
  ctx.fillText('反诈游戏工坊',56,67);
  ctx.font = 'bold 25px' + face;
  ctx.fillText(game.template.name,662,65);
  const w = !custom && card.art !== null ? art.width/3 : art.width;
  const height = w * 432 / 792;
  ctx.drawImage(art,custom ? 0 : (card.art ?? 0)*w,(art.height-height)*.35,w,height,54,100,792,432);
  ctx.textBaseline = 'top';
  for (const row of rows) {
    ctx.font = row.font;
    ctx.fillStyle = row.color;
    ctx.fillText(row.text,64,row.y);
  }
  for (const {replay,y,width,height} of replays) ctx.drawImage(replay,64,y,width,height);
  if (qr) ctx.drawImage(await loadImage(qr),635,canvas.height-236,180,180);
  return new Promise((resolve,reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error()), 'image/png'));
}

export function PosterButton({ game, qr, report, notify, variant = 'outline' }) {
  const [busy,setBusy] = useState(false);
  const label = report ? '保存复盘图' : '下载宣传海报';
  async function save() {
    if (busy) return;
    setBusy(true);
    try {
      const blob = await makePoster(game,qr,report);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = (report ? '案件复盘-' : '反诈宣传海报-') + game.case.name + '.png';
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 3000);
      notify('图片已生成，可分享给朋友。');
    } catch {
      notify('图片生成失败，请重新尝试。');
    } finally { setBusy(false); }
  }
  return <Button icon="download" variant={variant} disabled={busy} onClick={save}>{busy ? '正在生成…' : label}</Button>;
}

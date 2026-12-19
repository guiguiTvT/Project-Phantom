import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const settings = {
  '地铁':'subway station','高铁':'railway station','机场':'airport','医院':'hospital','诊所':'clinic',
  '药店':'pharmacy','超市':'supermarket','市场':'street market','快递':'parcel counter','驿站':'parcel pickup point',
  '火车站':'train station','球场':'sports field','图书馆':'library','咖啡':'coffee shop','养老院':'senior center',
  '银行':'bank lobby','电影':'cinema','游乐园':'amusement park','公交':'city bus','车站':'bus stop',
  '商场':'shopping mall','健身房':'gym','体育馆':'sports hall','食堂':'cafeteria','音乐节':'music festival',
  '演唱会':'concert','公园':'city park','博物馆':'museum','酒店':'hotel lobby','夜市':'night market',
  '餐厅':'restaurant','工厂':'factory','民宿':'guest house','便利店':'corner shop','海边':'beach',
};
function graph(checkpoint, seed, place, caseId) {
  const small=/v1-5|sd15/i.test(checkpoint);
  const person=['health','tour','elder-invest','pension'].includes(caseId) ? 'one senior citizen' : 'one young adult';
  const prompt = 'Editorial comic illustration, '+person+' using a mobile phone at a '+place+
    ', modern China, clear surprised expression, close composition, flat vibrant cobalt blue and lime green, bold dark ink contours, warm cream, clean vector art, halftone shading, no text';
  return {
    '1':{ class_type:'CheckpointLoaderSimple', inputs:{ ckpt_name:checkpoint } },
    '2':{ class_type:'EmptyLatentImage', inputs:{width:small?768:960,height:small?512:640,batch_size:1} },
    '3':{ class_type:'CLIPTextEncode', inputs:{ text:prompt,clip:['1',1] } },
    '4':{ class_type:'CLIPTextEncode', inputs:{ text:'text, written words, logo, watermark, photorealistic, QR code',clip:['1',1] } },
    '5':{ class_type:'KSampler', inputs:{ seed,steps:19,cfg:6,sampler_name:'euler',scheduler:'normal',denoise:1,
      model:['1',0],positive:['3',0],negative:['4',0],latent_image:['2',0] } },
    '6':{ class_type:'VAEDecode', inputs:{samples:['5',0],vae:['1',2]} },
    '7':{ class_type:'SaveImage',inputs:{filename_prefix:'FraudStudio',images:['6',0]} },
  };
}
export function createArt(store, directory, { request=fetch, env=process.env }={}) {
  const base = (env.COMFYUI_URL || 'http://127.0.0.1:8188').replace(/\/$/,'');
  const jobs = store.state.artQueue ??= {};
  for (const job of Object.values(jobs)) if(job.status==='queued') delete job.retryAfter;
  const path = id => join(directory,id+'.png');
  const info = { online:false };
  const call = async (url,options={}) => {
    const result=await request(base+url,{...options,signal:AbortSignal.timeout(8000)});
    if (!result.ok) throw new Error('ComfyUI 请求失败');
    return result;
  };
  let working=false;
  async function tick() {
    if (working || env.COMFYUI_DISABLED==='1') return;
    const item=Object.values(jobs).find(job => job.status==='working' || (job.status==='queued' && (job.retryAfter||0)<=Date.now()));
    if (!item) return;
    working=true;
    try {
      if (!item.prompt) {
        const catalogue=await (await call('/object_info/CheckpointLoaderSimple')).json();
        const names=catalogue.CheckpointLoaderSimple.input.required.ckpt_name[0];
        const checkpoint=env.COMFYUI_CHECKPOINT || names.find(name=>/sdxl|sd_xl|sd15|v1-5|dreamshaper|comic/i.test(name));
        if (!checkpoint || !names.includes(checkpoint)) throw new Error('请配置兼容的 SDXL 或 SD1.5 权重');
        const prompt=graph(checkpoint,parseInt(item.id.slice(0,8),16),item.place,item.caseId);
        const result=await (await call('/prompt',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({prompt})})).json();
        if (!result.prompt_id) throw new Error('任务未被接受');
        item.prompt=result.prompt_id;
        item.started=Date.now();
        item.status='working';
      } else {
        const history=await (await call('/history/'+encodeURIComponent(item.prompt))).json();
        const result=history[item.prompt];
        if (result?.status?.status_str==='error' || Date.now()-item.started>600000) {
          delete item.prompt;
          throw new Error('专属场景生成未完成');
        }
        const image=result?.outputs?.['7']?.images?.[0];
        if (!image) { info.online=true; return; }
        const query=new URLSearchParams({filename:image.filename, subfolder:image.subfolder||'',type:'output'});
        const response=await call('/view?'+query);
        const bytes=Buffer.from(await response.arrayBuffer());
        if (bytes.length>12_000_000 || bytes.subarray(0,8).toString('hex')!=='89504e470d0a1a0a') throw new Error('图片格式异常');
        mkdirSync(directory,{recursive:true});
        writeFileSync(path(item.id),bytes);
        item.status='ready';
      }
      info.online=true;
      delete item.retryAfter;
      store.save();
    } catch {
      info.online=false;
      item.status='queued';
      item.retryAfter=Date.now()+60000;
      store.save();
    } finally { working=false; }
  }
  function enqueue(venue,caseId) {
    const place=Object.entries(settings).find(([name])=>venue.includes(name))?.[1];
    if (!place || env.COMFYUI_DISABLED==='1') return;
    const id=createHash('sha256').update(caseId+'|'+place).digest('hex').slice(0,20);
    if (!jobs[id]) {
      if (Object.values(jobs).filter(item=>item.status!=='ready').length>=24) return;
      jobs[id]={ id,place,caseId,status:'queued' };
      store.save();
    }
    void tick();
    return id;
  }
  return { enqueue,tick,info,
    status:id=>jobs[id]?.status || 'missing',
    read:id=>/^[a-f0-9]{20}$/.test(id) && jobs[id]?.status==='ready' && existsSync(path(id)) ? readFileSync(path(id)) : null,
    count:()=>Object.values(jobs).filter(job=>job.status!=='ready').length,
  };
}

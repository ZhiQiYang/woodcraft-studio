// 121E 不開瀏覽器、不連 API。用剪貼簿、檔案、畫布、SDK 的替身驗證事件和送出的請求。
import assert from 'node:assert/strict';
const {M,newItem,cur,room,save,errs}=await import(process.env.KIT_URL+'rv119/L/hL.mjs');
const ev=s=>M.ev(s), call=(k,...a)=>ev(k)(...a);
let passed=0;
function eq(value,expected,label){assert.deepEqual(value,expected,label);passed++}
const AI=ev('AI'), photos=ev('AIM_PHOTOS'), requests=[],opts=[],replies=[];
const input=document.getElementById('aim-photo-file'), ta=document.getElementById('m-ai-ask');
const png={type:'image/png',name:'不送出去.png',size:40};
const jpg={type:'image/jpeg',size:128};
const marker='YWJjZGVmMTIzNDU2Nzg5';
const url='data:image/png;base64,'+marker;
const origin=document.getElementById, mk=document.createElement;
const nodes={};
for(const k of ['m-ai-ask','aim-photo-file','aim-photo-add','aim-photos','aim-photo-status','m-ai-new']) nodes[k]=origin(k);
nodes['m-ai-ask']=ta;nodes['aim-photo-file']=input;
document.getElementById=id=>nodes[id]||origin(id);
const tray=nodes['aim-photos'];
let cells=[],close=0;
tray.replaceChildren=()=>{cells=[]};tray.append=e=>cells.push(e);
document.createElement=k=>k==='canvas'?{
  getContext:()=>({fillRect(){},drawImage(){}}),
  toDataURL:t=>'data:'+t+';base64,'+marker
}:['span','button','img'].includes(k)?{kids:[],append(x){this.kids.push(x)},setAttribute(){}}:mk(k);
let paste;
ta.addEventListener=(kind,fn)=>{if(kind==='paste')paste=fn};
globalThis.createImageBitmap=async f=>{
  if(f.corrupt)throw Error('bad');
  return {width:2200,height:1100,close(){close++}};
};
newItem({site:room({w:2438,d:3252,h:2846}),name:'測試'});save();
const before=JSON.stringify(cur());
AI.open=false;
AI.SDK=class {
  constructor(o){
    opts.push(o.maxRetries);
    this.beta={messages:{stream(p){
      requests.push(structuredClone(p));
      const text=replies.shift();
      return {on(){},async finalMessage(){
        if(text===null)throw Error('network');
        return {stop_reason:'end_turn',content:[{type:'text',text}],usage:{}};
      }};
    }}};
  }
};
eq(call('aiEnabled'),false);
eq(call('aiSystem')[0].text.includes('不可臆測'),true);
eq(call('aiSendNote',false).includes('不自動附帶工項圖面'),true);
call('aimPhotoBind',ta);
let prevented=0;
const fire=data=>paste({clipboardData:data,preventDefault(){prevented++}});
fire({files:[],items:[{kind:'string',type:'text/plain'}]});
eq(prevented,0);eq(photos.length,0);
fire({files:[png],items:[{kind:'file',type:png.type,getAsFile:()=>png}]});
eq(prevented,1);eq(photos.length,1);eq(requests.length,0);
call('aimSubmit');eq(requests.length,0);
await ev('aimPhotoQueue');eq(photos[0].url,url);
call('aimSubmit');eq(photos.length,1,'未填金鑰保留圖片');eq(requests.length,0);
AI.keyMem='offline';
input.files=[jpg,{type:'image/webp',size:1},png];
await input.onchange();
eq(input.value,'');eq(photos.length,3);eq(cells.length,3);
eq(nodes['aim-photo-status'].textContent.includes('最多 3 張'),true);
cells[1].kids.at(-1).onclick();eq(photos.length,2);eq(cells.length,2);
eq(requests.length,0);
ta.value='請看這兩張圖';replies.push('{"格式":"壞資料"}','這是工項截圖。');
eq((await call('aimSubmit')).kind,'talk');
eq(photos.length,0);eq(requests.length,2);eq(opts,[0]);
const part=requests[0].messages.at(-1).content;
eq(part.map(x=>x.type),['image','image','text']);
eq(part[0].source,{type:'base64',media_type:'image/png',data:marker});
eq(part[1].source.media_type,'image/jpeg');
eq(part[2].text.includes('請看這兩張圖'),true);
eq(JSON.stringify(requests[0]).includes(png.name),false);
eq(JSON.stringify(requests[1]).includes(marker),false,'自動修正不重傳');
eq(JSON.stringify([AI.msgs,AI.log,localStorage._d,cur()]).includes(marker),false);
eq(AI.log[0].text.includes('附圖 2 張'),true);
ta.value='我改主意了，請解釋';replies.push('收到');
await call('aimSubmit');eq(opts,[0,2]);eq(JSON.stringify(requests[2]).includes(marker),false);
fire({files:[],items:[{kind:'file',type:png.type,getAsFile:()=>png}]});
await ev('aimPhotoQueue');eq(photos.length,1);replies.push('你想做什麼？');await call('aimSubmit');
eq(requests[3].messages.at(-1).content.at(-1).text.includes(ev('AI_IMAGE_ONLY')),true);
eq((JSON.stringify(requests[3]).split(marker).length-1),1);
await call('aimPhotoAdd',[{type:'image/svg+xml',size:10},{...png,size:17*1024*1024},{...png,corrupt:true}]);
eq(photos.length,0);eq(nodes['aim-photo-status'].textContent.includes('無法讀取'),true);
const queued=call('aimPhotoAdd',[png]);call('aimPhotoClear');await queued;eq(photos.length,0);eq(cells.length,0);
await call('aimPhotoAdd',[png]);ta.value='請看現場';replies.push(null);
eq((await call('aimSubmit')).kind,'error');eq(photos.length,0);eq(ta.value,'請看現場');
eq(AI.log.some(l=>l.text.includes('重新附圖')),true);
eq(JSON.stringify([AI.msgs,AI.log,localStorage._d,cur()]).includes(marker),false);
eq(JSON.stringify(cur()),before);eq(close,5);eq(errs.length,0);
console.log('t121E pass',passed,'fail 0');
process.exit(0);

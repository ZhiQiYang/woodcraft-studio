'use strict';
// Native export layout; raster checks use the same installed SVG renderer as
// the review artifacts, and are skipped when sharp is unavailable in bare Node.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict'),test=require('node:test');
const local=path.join(__dirname,'../index.html');
const sourcePath=path.resolve(process.env.GOUZUO_TEST_HTML||process.argv[2]||(fs.existsSync(local)?local:path.join(__dirname,'../public/apps/gouzuo/index.html')));
let sharp;try{sharp=require('sharp');}catch(_){/* optional raster verification */}

function native(file=sourcePath){
  const source=fs.readFileSync(file,'utf8'),scripts=[...source.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)];
  const last=scripts.findIndex(m=>m[1].includes('id="gouzuo-command-core"'));
  assert(last>2);
  const ctx={console,TextEncoder,TextDecoder,Uint8Array,ArrayBuffer,Blob,btoa};ctx.window=ctx;vm.createContext(ctx);
  for(let i=2;i<=last;i++)vm.runInContext(scripts[i][2],ctx);
  return ctx;
}
function longDocument(ctx,{count=13,newlines=false}={}){
  const C=ctx.WoodCore;
  let doc=C.makeDocument('free',C.clone({projectId:'dimension-output-test',title:'完整尺寸覆核'}));
  const firstName=newlines?'完成面\n'.repeat(28):'甲乙丙丁牆面與樓板的完成面參考名稱'.repeat(6);
  const otherName='WM@#%&ABC <板材> / 915×1830 '.repeat(4);
  doc=C.createReferencePath(doc,C.clone({id:'finish-a',name:firstName,points:[{id:'a1',x:0,y:1200},{id:'a2',x:1500,y:1200},{id:'a3',x:1500,y:1800}],closed:false,visible:true,locked:false}));
  doc=C.createReferencePath(doc,C.clone({id:'finish-b',name:otherName,points:[{id:'b1',x:0,y:800},{id:'b2',x:2300,y:800}],closed:false,visible:true,locked:false}));
  doc=C.createReferenceLine(doc,C.clone({id:'guide-long',name:'水平完成面基準'.repeat(15),axis:'y',position:1600,visible:true,locked:false}));
  for(let i=0;i<count;i++){
    const value=i%3===0?{axis:'x',a:{referencePathId:'finish-a',pointId:'a1'},b:{referencePathId:'finish-a',pointId:'a2'},offset:1000}
      :i%3===1?{axis:'x',a:{referencePathId:'finish-b',pointId:'b1'},b:{referencePathId:'finish-b',pointId:'b2'},offset:600}
      :{axis:'y',a:{value:0},b:{referenceLineId:'guide-long'},offset:2500};
    doc=C.createDimension(doc,C.clone({id:'dimension-'+i,...value}));
  }
  return doc;
}
const decode=value=>value.replace(/&(amp|lt|gt|quot|apos);/g,(_,key)=>({amp:'&',lt:'<',gt:'>',quot:'"',apos:"'"}[key]));
const attribute=(source,name)=>{const found=source.match(new RegExp('(?:^|\\s)'+name+'="([^"]*)"'));return found?decode(found[1]):null;};
function summaryRows(svg){
  return [...svg.matchAll(/<g data-dimension-summary-row="true"([^>]*)>([\s\S]*?)<\/g><\/g>/g)].map(match=>({
    y:Number(attribute(match[1],'data-row-y')),height:Number(attribute(match[1],'data-row-height')),
    columns:[...match[2].matchAll(/<g data-dimension-id="([^"]+)"([^>]*)>([\s\S]*?)(?:<\/g>|$)/g)].map(column=>({
      id:decode(column[1]),x:Number(attribute(column[2],'data-column-x')),width:Number(attribute(column[2],'data-column-width')),
      lines:[...column[3].matchAll(/<text([^>]*)>([\s\S]*?)<\/text>/g)].map(line=>({x:Number(attribute(line[1],'x')),y:Number(attribute(line[1],'y')),size:Number(attribute(line[1],'font-size')),text:decode(line[2])}))
    }))
  }));
}
function expectedLabels(ctx,doc){
  const fmt=new Intl.NumberFormat('en-US',{maximumFractionDigits:2});
  const label=ref=>ref.referencePathId?doc.referencePaths.find(p=>p.id===ref.referencePathId).name+' P'+(doc.referencePaths.find(p=>p.id===ref.referencePathId).points.findIndex(p=>p.id===ref.pointId)+1):ref.referenceLineId?doc.referenceLines.find(l=>l.id===ref.referenceLineId).name:fmt.format(ref.value);
  return new Map(doc.dimensions.map(d=>[d.id,`${d.axis==='x'?'水平':'垂直'}  ${fmt.format(ctx.WoodCore.dimensionValue(doc,d))} mm   ｜   ${label(d.a)} → ${label(d.b)}`.replace(/\r\n?|\n/g,'')]));
}
function checkRows(pages,expected,{printed=false}={}){
  const labels=new Map();let count=0;
  for(const svg of pages){
    const rows=summaryRows(svg);let previousBottom=-Infinity;
    const pageHeight=Number(svg.match(/^<svg[^>]* height="([^"]+)"/)[1]);
    for(const row of rows){
      count++;assert(row.y>=previousBottom,'summary rows overlap');assert(row.y+row.height<=pageHeight-38,'summary crosses footer');
      if(printed)assert(row.y+row.height<=922,'summary row crosses print content limit');
      previousBottom=row.y+row.height;
      assert(row.columns.length>=1&&row.columns.length<=2);
      for(const [i,col] of row.columns.entries()){
        assert(col.x>=58&&col.x+col.width<=1542);if(i)assert(row.columns[i-1].x+row.columns[i-1].width<col.x);
        for(const line of col.lines){assert.equal(line.x,col.x);assert(line.y-line.size>=row.y);assert(line.y+8<=row.y+row.height,'text descenders leave their row');}
        labels.set(col.id,(labels.get(col.id)||'')+col.lines.map(line=>line.text).join(''));
      }
    }
  }
  assert(count>0,'dimension layout metadata must be present');
  assert.deepEqual(labels,expected,'all original names, numbers, arrows and point IDs survive wrapping');
  return count;
}
const xml=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
async function measuredInk(text,font="'Noto Sans CJK TC',Arial,sans-serif"){
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="2400" height="90"><text x="12" y="48" font-family="${font}" font-size="22">${xml(text)}</text></svg>`;
  const {data,info}=await sharp(Buffer.from(svg)).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  let right=-1,top=info.height,bottom=-1;
  for(let y=0;y<info.height;y++)for(let x=0;x<info.width;x++)if(data[(y*info.width+x)*4+3]){right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);}
  return {right:right-12,top:top-48,bottom:bottom-48};
}

module.exports={native,longDocument,summaryRows,expectedLabels,checkRows,measuredInk};
if(require.main===module){
test('full section SVG wraps complete long dimension references and keeps successive rows separate',()=>{
  const ctx=native(),doc=longDocument(ctx),before=ctx.GouzuoCommand.documentHash(doc);
  const svg=ctx.WoodRender.exportSVG(doc,{detail:false,date:null,prefix:'summary-full-'});
  checkRows([svg],expectedLabels(ctx,doc));
  assert(summaryRows(svg).some(row=>row.height>40));assert.equal(ctx.GouzuoCommand.documentHash(doc),before);
});
test('printed dimension rows use their full wrapped height and preserve every label across pages',()=>{
  const ctx=native(),doc=longDocument(ctx),pages=ctx.WoodRender.exportPrintPages(doc,{detail:false,date:null,prefix:'summary-print-'});
  checkRows(pages,expectedLabels(ctx,doc),{printed:true});assert(pages.filter(page=>summaryRows(page).length).length>1);
});
test('an unusually tall imported multiline reference splits across printed pages without losing text',()=>{
  const ctx=native(),doc=longDocument(ctx,{count:3,newlines:true}),pages=ctx.WoodRender.exportPrintPages(doc,{detail:false,date:null,prefix:'summary-tall-'});
  const count=checkRows(pages,expectedLabels(ctx,doc),{printed:true});assert(count>Math.ceil(doc.dimensions.length/2));
});
test('compact and unpaired dimensions keep compact rows without creating an empty second label',()=>{
  const ctx=native(),C=ctx.WoodCore;let doc=C.makeDocument('free',C.clone({projectId:'compact-dimensions'}));
  for(let i=0;i<3;i++)doc=C.createDimension(doc,C.clone({id:'short-'+i,axis:'x',a:{value:0},b:{value:100},offset:i*100}));
  const svg=ctx.WoodRender.exportSVG(doc,{detail:false,date:null,prefix:'summary-short-'}),rows=summaryRows(svg);
  checkRows([svg],expectedLabels(ctx,doc));assert.equal(rows.length,2);assert(rows.every(row=>row.height===40));assert.equal(rows[1].columns.length,1);
});
test('rasterized CJK and wide Latin dimension lines remain inside their column and row', {skip:!sharp&&'sharp is unavailable'},async()=>{
  const ctx=native(),doc=longDocument(ctx),svg=ctx.WoodRender.exportSVG(doc,{detail:false,date:null,prefix:'summary-measure-'});
  const cache=new Map();
  for(const row of summaryRows(svg))for(const col of row.columns)for(const line of col.lines){
    for(const font of ["'Noto Sans CJK TC',Arial,sans-serif",'Arial,sans-serif']){
      const key=font+'|'+line.text;if(!cache.has(key))cache.set(key,await measuredInk(line.text,font));
      const ink=cache.get(key);assert(ink.right<col.width,`ink exceeds ${col.width}px: ${line.text}`);assert(line.y+ink.top>=row.y);assert(line.y+ink.bottom<row.y+row.height);
    }
  }
});
}

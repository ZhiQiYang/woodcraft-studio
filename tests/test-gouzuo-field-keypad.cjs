"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const {fixture} = require("./test-gouzuo-text-transfer.cjs");

// Exercise the shipped keypad and length parser. The dialog seam has no timers
// or browser package, so the press which opens a sheet can be replayed in CI.
function setup() {
  const f=fixture();
  f.run(f.actual("openFieldKeypad"));
  f.run(`
    let fieldKeypadSession=null, fieldPointerSequence=5, sheet;
    const preview=[],commits=[],cancelled=[],showNumber=String;
    document.createElement=tag=>{
      const parts=new Map(),children=[];
      const el={children,dataset:{},listeners:{},isConnected:true,
        querySelector(s){if(!parts.has(s))parts.set(s,document.createElement("span"));return parts.get(s);},
        querySelectorAll(s){return s==="button"?children:[];},append(child){children.push(child);},
        matches(){return false;},focus(){},setAttribute(k,v){this[k]=v;},
        hasAttribute(k){return k==="data-preset" && this.dataset.preset!==undefined;},
        addEventListener(k,fn){this.listeners[k]=fn;},
        showModal(){this.open=true;},close(){this.open=false;},remove(){this.isConnected=false;}
      };
      return el;
    };
    document.body={append(el){sheet=el;}};
    function open(opts={}){
      openFieldKeypad({title:"離地多高？",value:0,presets:[0,300,900],
        onPreview:mm=>preview.push(mm),onConfirm:mm=>commits.push(mm),onCancel:()=>cancelled.push(true),...opts});
    }
    function hit(data,begin=true){
      if(begin)fieldPointerSequence++;
      const b=document.createElement("button");Object.assign(b.dataset,data);
      sheet.listeners.click({detail:1,target:{closest:()=>b},preventDefault(){},stopPropagation(){}});
    }
  `);
  return f;
}

test("opening touch cannot type into its newly opened keypad; previews can be cancelled",()=>{
  const f=setup();
  f.run(`open();hit({key:"2"},false);assert.equal(preview.at(-1),0);
    hit({preset:"900"});assert.equal(preview.at(-1),900);assert.equal(commits.length,0);
    hit({key:"cancel"});assert.equal(cancelled.length,1);assert.equal(commits.length,0);
    assert.equal(sheet.open,false);`);
});

test("mixed Taiwan units apply once and reject incomplete expressions",async()=>{
  const f=setup();
  await f.run(`(async()=>{
    open();hit({mode:"tai"});for(const key of ["2","尺","3"])hit({key});
    assert.equal(sheet.querySelector('[data-key="apply"]').disabled,true);
    for(const key of ["寸","2","分"])hit({key});
    assert.equal(preview.at(-1),703.03);
    hit({key:"apply"});hit({key:"apply"});await Promise.resolve();
    assert.deepEqual(commits,[703.03]);assert.equal(sheet.open,false);
  })()`);
});

test("rejected commits preserve the editable session and show the reason",async()=>{
  const f=setup();
  await f.run(`(async()=>{
    open({onConfirm(){throw Error("與材料重疊");}});
    hit({preset:"300"});hit({key:"apply"});await Promise.resolve();
    assert.equal(sheet.open,true);assert.equal(sheet.querySelector(".field-keypad-error").textContent,"與材料重疊");
    hit({key:"cancel"});assert.equal(sheet.open,false);
  })()`);
  assert.ok(f.source.includes('data-keypad-active'));
});

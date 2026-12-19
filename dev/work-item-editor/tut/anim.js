(function(){
  var data=document.getElementById('anim-data'); if(!data) return; var flows=JSON.parse(data.textContent), W=1280, H=800, current=null;
  var IC={play:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 4.5v15l13-7.5z"/></svg>',pause:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 4h4.5v16H6zM13.5 4H18v16h-4.5z"/></svg>',prev:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>',next:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg>',again:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/></svg>'};
  var ACT={click:'點一下',type:'輸入',pick:'選擇',key:'按鍵',drag:'拖曳',look:''};
  [].forEach.call(document.querySelectorAll('.anim'),function(root){
    var fl=flows[root.getAttribute('data-flow')]; if(!fl) return; var fr=fl.frames, n=fr.length;
    var stage=root.querySelector('.anim-stage'), imgs=stage.querySelectorAll('img'), cur=root.querySelector('.anim-cur'), ring=root.querySelector('.anim-ring'), rip=root.querySelector('.anim-rip'), typ=root.querySelector('.anim-typ');
    var view=document.createElement('div'); view.className='anim-view'; [].slice.call(stage.childNodes).forEach(function(c){ if(!(c.classList&&c.classList.contains('anim-big'))) view.appendChild(c); }); stage.insertBefore(view,stage.firstChild);
    var zm={z:1,l:0,t:0};
    function zoom(f){ var z=(f&&f.at&&stage.clientWidth<560)?2:1, tx=0, ty=0; if(z>1){ tx=Math.min(0,Math.max(1-z,.5-z*f.at[0]/W)); ty=Math.min(0,Math.max(1-z,.5-z*f.at[1]/H)); } zm={z:z,l:-tx/z,t:-ty/z}; view.style.setProperty('--z',z); view.style.transform=z>1?'translate('+(tx*100)+'%,'+(ty*100)+'%) scale('+z+')':'none'; }
    var capN=root.querySelector('.anim-cap b'), capT=root.querySelector('.anim-cap span'), bar=root.querySelector('.anim-bar'), bPrev=root.querySelector('.pv'), bNext=root.querySelector('.nx'), bPlay=root.querySelector('.pp');
    var st={i:0,playing:false,timers:[],front:0,loaded:{},token:0};
    bPrev.innerHTML=IC.prev; bNext.innerHTML=IC.next; bPlay.innerHTML=IC.play;
    for(var k=0;k<n;k++){ var seg=document.createElement('i'); seg.setAttribute('data-k',k); bar.appendChild(seg); }
    function src(i){ return 'anim/'+fr[i].i+'.webp'; }
    function load(i,cb){ if(i<0||i>=n){ cb&&cb(); return; } if(st.loaded[i]===true){ cb&&cb(); return; } var im=new Image(); im.onload=im.onerror=function(){ st.loaded[i]=true; cb&&cb(); }; im.src=src(i); }
    function later(fn,ms){ var t=setTimeout(fn,ms); st.timers.push(t); return t; }
    function stopTimers(){ st.timers.forEach(clearTimeout); st.timers=[]; st.token++; }
    function overlay(i,withCursor){
      var f=fr[i]; ring.classList.remove('on'); typ.classList.remove('on'); rip.classList.remove('go');
      if(!f.at||!withCursor){ if(!f.at){ cur.classList.remove('on'); zoom(null); } return; }
      zoom(f);
      cur.style.left=(f.at[0]/W*100)+'%'; cur.style.top=(f.at[1]/H*100)+'%'; cur.classList.add('on');
      if(f.r){ ring.style.left=((f.r[0]-4)/W*100)+'%'; ring.style.top=((f.r[1]-4)/H*100)+'%'; ring.style.width=((f.r[2]+8)/W*100)+'%'; ring.style.height=((f.r[3]+8)/H*100)+'%'; }
    }
    function effect(i){
      var f=fr[i]; if(!f.at) return;
      if(f.r) ring.classList.add('on');
      if(f.a==='type'||f.a==='pick'||f.a==='drag'){ typ.innerHTML='<small>'+(f.a==='pick'?'選擇':f.a==='drag'?'拖到':'輸入')+'</small>'; typ.appendChild(document.createTextNode(f.t||'')); var x=f.at[0]/W*100, y=f.at[1]/H*100, up; typ.style.right='auto'; if(zm.z>1){ typ.style.left=((zm.l+.5/zm.z)*100)+'%'; typ.style.transform='translateX(-50%)'; typ.style.maxWidth=(92/zm.z)+'%'; up=(f.at[1]/H-zm.t)*zm.z>.6; } else { typ.style.left=Math.min(x,62)+'%'; typ.style.transform=''; typ.style.maxWidth=''; up=y>78; } var gap=5/zm.z; if(up){ typ.style.top='auto'; typ.style.bottom=(100-y+gap)+'%'; } else { typ.style.bottom='auto'; typ.style.top=(y+gap)+'%'; } typ.classList.add('on'); }
      else { rip.style.left=(f.at[0]/W*100)+'%'; rip.style.top=(f.at[1]/H*100)+'%'; rip.classList.remove('go'); void rip.offsetWidth; rip.classList.add('go'); }
    }
    function paint(i){
      st.i=i; var f=fr[i], back=imgs[1-st.front]; back.src=src(i); back.alt=fl.title+'：第 '+(i+1)+' 個畫面（編輯器實際畫面）'; back.classList.add('on'); imgs[st.front].classList.remove('on'); st.front=1-st.front;
      capN.textContent=(i+1)+' / '+n; capT.textContent=(f.a&&f.a!=='look'&&ACT[f.a]?'':'')+f.c;
      [].forEach.call(bar.children,function(s,k){ s.className=k<i?'done':k===i?'now':''; });
      bPrev.disabled=i===0; bNext.disabled=i===n-1;
    }
    function show(i,manual){ stopTimers(); load(i,function(){ paint(i); if(manual){ cur.classList.add('jump'); overlay(i,true); effect(i); void cur.offsetWidth; cur.classList.remove('jump'); } }); load(i+1); }
    function setPlaying(p){ st.playing=p; bPlay.innerHTML=p?IC.pause:(st.i===n-1?IC.again:IC.play); bPlay.setAttribute('aria-label',p?'暫停':(st.i===n-1?'重播':'播放')); if(p){ if(current&&current!==api) current.pause(); current=api; } }
    function run(i){
      var tok=++st.token; st.timers.forEach(clearTimeout); st.timers=[];
      load(i,function(){ if(tok!==st.token) return; paint(i); overlay(i,false); load(i+1);
        var f=fr[i], read=Math.max(1900,f.c.length*130);
        if(!f.at||f.a==='look'){ cur.classList.remove('on'); if(i===n-1){ later(function(){ setPlaying(false); },Math.min(600,f.h||600)); return; } later(function(){ run(i+1); },f.h||read+500); return; }
        var tAct=Math.max(1500,read-300);
        later(function(){ overlay(i,true); },450);
        later(function(){ effect(i); },tAct);
        later(function(){ if(i===n-1){ setPlaying(false); return; } load(i+1,function(){ if(tok===st.token) run(i+1); }); },tAct+((f.a==='type'||f.a==='pick'||f.a==='drag')?1250:650));
      });
    }
    var api={pause:function(){ if(!st.playing) return; stopTimers(); setPlaying(false); }};
    function toggle(){ root.classList.add('started'); if(st.playing){ api.pause(); return; } setPlaying(true); run(st.i===n-1?0:st.i); }
    root.querySelector('.anim-big').addEventListener('click',toggle); bPlay.addEventListener('click',toggle);
    stage.addEventListener('click',function(e){ if(e.target.closest('.anim-big')) return; toggle(); });
    bPrev.addEventListener('click',function(){ root.classList.add('started'); api.pause(); if(st.i>0) show(st.i-1,true); setPlaying(false); });
    bNext.addEventListener('click',function(){ root.classList.add('started'); api.pause(); if(st.i<n-1) show(st.i+1,true); else setPlaying(false); });
    bar.addEventListener('click',function(e){ var s=e.target.closest('i'); if(!s) return; root.classList.add('started'); api.pause(); show(+s.getAttribute('data-k'),true); });
    root.addEventListener('keydown',function(e){ if(e.target.closest('button')&&e.key!=='ArrowLeft'&&e.key!=='ArrowRight') return; if(e.key==='ArrowLeft'){ e.preventDefault(); bPrev.click(); } if(e.key==='ArrowRight'){ e.preventDefault(); bNext.click(); } });
    if('IntersectionObserver' in window) new IntersectionObserver(function(es){ es.forEach(function(en){ if(!en.isIntersecting) api.pause(); }); },{threshold:.15}).observe(stage);
    document.addEventListener('visibilitychange',function(){ if(document.hidden) api.pause(); });
    st.loaded[0]=true; capN.textContent='1 / '+n; capT.textContent=fr[0].c; bar.children[0].className='now'; bPrev.disabled=true;
  });
})();

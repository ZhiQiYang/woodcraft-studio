(function(){
  var W=1280,H=800;
  var a=document.getElementById('open-editor');
  if(a && (location.protocol==='file:' || location.pathname.indexOf('/apps/')<0)) a.href='../work-item-editor.html';
  function clear(step){
    var shot=step.querySelector('.shot'), inn=step.querySelector('.shot-in');
    shot.classList.remove('act'); inn.style.transform=''; inn.style.setProperty('--z',1);
    step.querySelectorAll('.on').forEach(function(e){e.classList.remove('on')});
    step.querySelector('.reset').hidden=true; step._i=null;
  }
  function place(step){
    var i=step._i; if(i==null) return;
    var shot=step.querySelector('.shot'), inn=step.querySelector('.shot-in'), mk=step.querySelector('.mk[data-i="'+i+'"]');
    var r=mk.getAttribute('data-r').split(',').map(Number), cw=shot.clientWidth, ch=shot.clientHeight, s=cw/W;
    var margin=cw<600?70:150;
    var z=Math.min(cw/((r[2]+margin*2)*s), ch/((r[3]+margin*2)*s), cw<600?3.4:2.4); if(z<1.12) z=1;
    var cx=(r[0]+r[2]/2)*s, cy=(r[1]+r[3]/2)*s;
    var tx=Math.min(0,Math.max(cw-cw*z, cw/2-cx*z)), ty=Math.min(0,Math.max(ch-ch*z, ch/2-cy*z));
    inn.style.setProperty('--z',z); inn.style.transform=z===1?'':'translate('+tx+'px,'+ty+'px) scale('+z+')';
    step.querySelector('.reset').hidden=(z===1);
  }
  var SM=matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth';
  function activate(step,i,fromNote,noScroll){
    if(step._i===i){ clear(step); return; }
    document.querySelectorAll('.step').forEach(function(s){ if(s!==step && s._i!=null) clear(s); });
    step.querySelectorAll('.on').forEach(function(e){e.classList.remove('on')});
    step._i=i; step.querySelector('.shot').classList.add('act');
    step.querySelector('.mk[data-i="'+i+'"]').classList.add('on');
    var li=step.querySelector('.notes li[data-i="'+i+'"]'); li.classList.add('on');
    place(step);
    if(noScroll) return;
    if(fromNote){ var sr=step.querySelector('.shot').getBoundingClientRect(); if(sr.top<60||sr.bottom>innerHeight) step.querySelector('.shot').scrollIntoView({block:'center',behavior:SM}); }
    else li.scrollIntoView({block:'nearest',behavior:SM});
  }
  /* 搜尋跳過來時用：放大那個元件，不另外捲動 */
  window.guideActivate=function(step,i){ if(step._i!==i) activate(step,i,false,true); };
  document.addEventListener('click',function(e){
    var t=e.target.closest('.mk,.notes li,.reset'); if(!t) return; var step=t.closest('.step');
    if(t.classList.contains('reset')) return clear(step);
    activate(step,t.getAttribute('data-i'),t.tagName==='LI');
  });
  document.addEventListener('keydown',function(e){
    if((e.key==='Enter'||e.key===' ') && e.target.matches && e.target.matches('.notes li')){ e.preventDefault(); activate(e.target.closest('.step'),e.target.getAttribute('data-i'),true); }
    if(e.key==='Escape') document.querySelectorAll('.step').forEach(function(s){ if(s._i!=null) clear(s); });
  });
  if(matchMedia('(hover:hover)').matches){
    document.addEventListener('mouseover',function(e){
      var li=e.target.closest('.notes li'); if(!li) return; var step=li.closest('.step'), shot=step.querySelector('.shot');
      shot.classList.add('hov'); step.querySelectorAll('.mk.hv').forEach(function(m){m.classList.remove('hv')});
      step.querySelector('.mk[data-i="'+li.getAttribute('data-i')+'"]').classList.add('hv');
    });
    document.addEventListener('mouseout',function(e){
      var li=e.target.closest('.notes li'); if(!li) return; var step=li.closest('.step');
      step.querySelector('.shot').classList.remove('hov'); step.querySelectorAll('.mk.hv').forEach(function(m){m.classList.remove('hv')});
    });
  }
  var rt; addEventListener('resize',function(){ clearTimeout(rt); rt=setTimeout(function(){ document.querySelectorAll('.step').forEach(function(s){ if(s._i!=null) place(s); }); },120); });
  var links=[].slice.call(document.querySelectorAll('.toc a')), secs=links.map(function(l){return document.getElementById(l.getAttribute('data-ch'))});
  function spy(){ var y=scrollY+140, k=0; secs.forEach(function(s,i){ if(s.offsetTop<=y) k=i; });
    links.forEach(function(l,i){ var on=i===k; if(on!==l.classList.contains('on')){ l.classList.toggle('on',on); if(on && innerWidth<=900) tocX(l); } }); }
  /* 手機上方章節列：只橫向捲到目前章節，不能用 scrollIntoView（會連整頁一起上下捲） */
  function tocX(l){ var p=l.parentElement; while(p && p!==document.body && !(p.scrollWidth>p.clientWidth+1 && /(auto|scroll)/.test(getComputedStyle(p).overflowX))) p=p.parentElement; if(!p || p===document.body) return; var pr=p.getBoundingClientRect(), lr=l.getBoundingClientRect(); p.scrollLeft+=(lr.left+lr.width/2)-(pr.left+pr.width/2); }
  addEventListener('scroll',spy,{passive:true}); spy();
})();

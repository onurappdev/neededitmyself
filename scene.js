(() => {
  'use strict';
  const scene = document.querySelector('[data-scene="packmylook"]');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  if (!scene || navigator.connection?.saveData || !window.createImageBitmap ||
      !CSS.supports('height:100svh') || !CSS.supports('position:sticky')) return;
  const journey = scene.querySelector('.journey'), stage = journey.querySelector('.stage');
  const mast = stage.querySelector('.mast'), days = scene.querySelector('.days');
  const schedule = days.parentElement, captions = [...days.children];
  const canvas = stage.querySelector('canvas'), g = canvas.getContext('2d');
  if (!g) return;
  const file = new URL('paris-kareler.bin', document.currentScript.src);
  const clamp = x => Math.max(0,Math.min(x,1));
  const ease = (a,b,x) => { const f=clamp((x-a)/(b-a)); return f*f*(3-2*f); };
  const mix = (x,y,q) => x+(y-x)*q;
  const pi = Math.PI, end = 218;
  let w,h,portrait,narrow,top,travel,position=0,target=0,previousY=scrollY;
  let raf=0,last=0,live=false,generation=0,loading,observer,limit=0,dirty=true;
  const frames = new Map(), pending = new Set();
  let slices=[], queue=[];

  // One transfer, independent alpha plates. Only decode a window around the playhead.
  function pump(){
    const run=generation;
    while(queue.length && pending.size<3){
      const id=queue.shift();
      if(frames.has(id) || pending.has(id)) continue;
      pending.add(id);
      createImageBitmap(new Blob([slices[id]],{type:'image/webp'})).then(image=>{
        if(run!==generation){image.close();return;}
        pending.delete(id);
        frames.set(id,image);
        pump();
        if(live && dirty) request();
      }).catch(()=>{ if(run===generation) stop(); });
    }
  }
  function prepare(n,dir){
    queue=[n,146];
    const radius=w<720?6:10;
    for(let i=1;i<=radius;i++){
      queue.push(n+dir*i);
      if(i<=4) queue.push(n-dir*i);
    }
    queue=queue.filter(i=>i>=0 && i<=146);
    for(const [i,image] of frames){
      if(i!==146 && Math.abs(i-n)>radius+1){image.close();frames.delete(i);}
    }
    pump();
  }

  // Original two-colour rooftop illustration. Cache the repeated buildings once.
  function skyline(){
    const tile=document.createElement('canvas');
    tile.width=1800; tile.height=440;
    const c=tile.getContext('2d');
    for(let row=0;row<2;row++){
      let x=0;
      for(let j=0;j<12;j++){
        const y=(row?211:123)+Math.round(58*Math.sin(j*23+row*13));
        const ink=row?'#cc8568':'#e7b79d';
        c.fillStyle=ink;
        c.fillRect(x+26,y-46,13,58); c.fillRect(x+45,y-38,10,43);
        c.beginPath();c.moveTo(x,y+36);c.lineTo(x+14,y);c.lineTo(x+136,y);c.lineTo(x+150,y+36);c.fill();
        c.fillRect(x,y+36,151,404-y);
        c.fillStyle=row?'#efbc99':'#f4dac3';
        c.fillRect(x,y+40,149,398-y);
        c.fillStyle=ink;
        for(let k=0;k<4;k++){
          const l=x+14+k*35;
          c.fillStyle='#ffecd6';c.fillRect(l,y+14,15,20);
          c.fillStyle=ink;
          for(let a=y+54;a<430;a+=47){
            c.fillRect(l,a,7,24);c.fillRect(l+9,a,7,24);
            c.fillRect(x,a+29,150,3);
          }
        }
        x+=150;
      }
    }
    return tile;
  }
  let roofs;
  function city(t,base,opacity){
    if(opacity<=0) return;
    g.save();g.globalAlpha=opacity;
    const size=Math.min(w*.53,h*.48);
    const x=w*(portrait?.926:.954)-Math.max(0,t-42)*w*(portrait?.0037:.0041);
    g.translate(x,base);g.scale(size/200,size/200);
    g.fillStyle='#f4b17d';g.beginPath();g.arc(19,-114,64,0,pi*2);g.fill();
    g.fillStyle='#9b4835';
    g.fill(new Path2D('M-60 0 Q-10 -48 -4 -176 H4 Q10 -48 60 0 H35 Q0 -54 -35 0Z M-19 -54 L0 -134 L19 -54Z'),'evenodd');
    g.fillRect(-30,-65,60,6);g.fillRect(-16,-113,32,5);
    g.fillRect(-7,-177,14,6);g.fillRect(-1,-198,2,23);
    g.restore();
    g.save();g.globalAlpha=opacity;
    const span=size*3.3;
    if(!roofs) roofs=skyline();
    for(let l=-((t*span*.009)%span);l<w;l+=span)
      g.drawImage(roofs,l,base-size*.58,span+.5,size*.58+1);
    g.restore();
  }
  function shade(x,y,width,height,a){
    g.save();g.translate(x,y);g.scale(width,height);
    const grad=g.createRadialGradient(0,0,0,0,0,1);
    grad.addColorStop(0,'rgba(54,19,6,'+a+')');grad.addColorStop(1,'rgba(54,19,6,0)');
    g.fillStyle=grad;g.fillRect(-1,-1,2,2);g.restore();
  }
  function stamp(id,x,y,width,angle=0,alpha=1){
    g.save();g.translate(x,y);g.rotate(angle);g.globalAlpha=alpha;
    g.drawImage(frames.get(id),-width/2,-width*5/16,width,width*5/8);
    g.restore();
  }
  function paint(t,n){
    g.clearRect(0,0,w,h);
    const landing=ease(42,68,t), ride=ease(68,108,t), turn=ease(97,145,t);
    const street=ease(37,59,t), map=ease(135,218,t);
    const angle=pi*.5*ease(101,145,t);
    const startW=Math.min(w*(portrait?1.48:.92),h*(portrait?1.035:1.22));
    const carW=mix(Math.min(w*(portrait?1.12:.69),h*1.08)*(1+.08*ride),
      Math.min(h*.294,w*(narrow?.305:.36)),turn);
    const lane=w*(narrow?.136:.5);
    const cy=h*mix(portrait?.655:.594,.56,ride);
    const ground=cy+carW*(.222+.016*ride);
    const carX=mix(mix(-.43*carW,w*(portrait?.478:.451),ease(40,67,t))+ride*w*(portrait?.071:.124),lane,turn);
    const carY=mix(cy,h*(.125+.74*map),turn);
    const mx=w*(mix(portrait?.5:.257,portrait?.45:.43,street)-ride*.24);
    const my=h*mix(portrait?.22:.43,portrait?.26:.36,street);
    mast.style.transform='translate('+mx+'px,'+my+'px) translate(-50%,-50%) scale('+mix(1,portrait?1.11:1.53,street)+')';
    mast.style.opacity=1-ease(78,104,t);
    const lift=ease(25,53,t);
    const bx=mix(w*(portrait?.5:.712),w*(portrait?.5:.61),lift);
    const by=mix(h*(portrait?.604:.453),h*(portrait?.412:.365),lift)-h*.024*Math.sin(pi*clamp(t/26));
    if(t<54){
      g.save();g.globalAlpha=1-ease(25,51,t);
      g.lineWidth=1.6;g.strokeStyle='#b36950';g.setLineDash([4,7]);
      g.beginPath();
      if(portrait){
        g.moveTo(w*.35,h*.329);g.bezierCurveTo(-w*.22,h*.5,w*.21,h*.81,w*.58,h*.75);
      }else{
        g.moveTo(w*.125,h*.644);g.bezierCurveTo(w*.29,h*.89,w*.54,h*.78,w*.47,h*.658);
        g.bezierCurveTo(w*.411,h*.544,w*.33,h*.882,w*.716,h*.717);
      }
      g.lineDashOffset=-t*3;g.stroke();g.restore();
      shade(bx,portrait?Math.min(h*.91,h*.654+startW*.25):h*.81,startW*.295,h*.046,.24*(1-lift));
    }
    city(t,ground,street*(1-ease(90,111,t)));
    if(street>0){
      const depth=ease(91,127,t);
      const breadth=mix(h*.145,carW*.59,depth);
      const span=w+h;
      g.save();
      // Match the apparent heading as the camera turns toward the hood.
      const yaw=.498*ease(68,94,t)*(1-ease(94,138,t));
      const pitch=.112+.042*ease(68,91,t)+(pi/2-.1545)*ease(96,145,t);
      const heading=Math.atan(Math.tan(yaw)*Math.sin(pitch))*ease(93,114,t);
      g.translate(carX,carY);
      g.rotate(angle+heading);
      g.translate(0,(ground+.28*breadth-cy)*(1-depth));
      g.globalAlpha=street;
      g.fillStyle='#204c45';
      g.fillRect(-span,-breadth*.5,span*2,breadth);
      g.fillStyle='#efcd9b';
      for(const sign of [-1,1])g.fillRect(-span,breadth*.43*sign,span*2,1.4);
      g.fillStyle='#fff2cf';
      const unit=Math.max(36,breadth*.95);
      const offset=(((t-40)*.11+map*4.7)%1)*unit;
      for(let x=-Math.ceil(span/unit)*unit-offset;x<span;x+=unit)
        g.fillRect(x,breadth*.14*(1-depth)-1,unit*.47,Math.max(2,breadth*.027));
      g.restore();
      g.save();g.translate(carX,carY);g.rotate(angle);
      shade(0,carW*mix(.219,.04,depth),carW*.388,carW*mix(.052,.24,depth),.64);
      g.restore();
      stamp(t<67.5?146:n,carX,carY,carW,angle);
    }
    // The case and the empty car move independently until the roof meets the case.
    if(t<67.5){
      const scale=startW*(1-.20*lift-.1*ease(19,31,t)*(1-ease(38,49,t)));
      const x=mix(bx,mix(-.43*carW,w*(portrait?.478:.451),ease(40,67,Math.min(67,t+5)))-carW*.05475,ease(49,68,t));
      const y=mix(by,carY-carW*.1275,landing)-Math.sin(pi*landing)*h*.079;
      const spin=pi*ease(22,50,t);
      const size=mix(scale*1.61,carW*2.68/5.37,landing);
      const blend=ease(40,47,t);
      if(blend<1) stamp(Math.min(n,43),x,y,size/1.61,spin,1-ease(.48,1,blend));
      if(blend>0) stamp(Math.max(44,n),x,y,size,spin-pi,ease(0,.58,blend));
    }
    captions.forEach((el,i)=>{
      const p=ease(132+i*27,156+i*27,t);
      const y=(.213+i*.284)*h;
      el.style.opacity=p;
      el.style.transform='translateY('+(y+(1-p)*.105*h)+'px) translateY(-50%)';
      if(p>0){
        const side=narrow||i===1?1:-1;
        const x=lane+side*carW*.295;
        g.save();g.globalAlpha=p;g.fillStyle='#983f2d';g.strokeStyle='#f6f5f0';g.lineWidth=3;
        g.beginPath();g.arc(x,y,Math.min(9,w*.017),0,pi*2);g.fill();g.stroke();g.restore();
      }
    });
  }
  function request(){
    if(live && !raf) raf=requestAnimationFrame(tick);
  }
  function tick(now){
    raf=0;
    const dt=last?Math.max(0,Math.min(.05,(now-last)/1000)):1/60;
    last=now;
    const delta=target-position, dir=delta<0?-1:1;
    const next=Math.abs(delta)<.045?target:position+dir*Math.min(43*dt,Math.abs(delta)*(1-Math.exp(-dt*15)));
    const n=Math.min(145,Math.round(next));
    prepare(n,dir);
    dirty=true;
    if(!frames.has(n)||!frames.has(146)||(next>40 && next<47 && !(frames.has(43)&&frames.has(44)))) return;
    position=next;
    paint(position,n);
    dirty=false;
    if(position!==target) request();
    else last=0;
  }
  function measure(){
    if(!live) return;
    const rect=journey.getBoundingClientRect();
    // The Paris stage sticks just below the product links.
    top=scrollY+rect.top-(parseFloat(getComputedStyle(stage).top)||0);
    w=stage.clientWidth; h=stage.clientHeight;
    travel=Math.max(1,rect.height-h);
    portrait=w<=h; narrow=(w<=700 && w<=1.25*h)||w<=.75*h;
    const scale=Math.min(devicePixelRatio,2,2200/Math.max(w,h));
    if(canvas.width!==Math.round(w*scale)) canvas.width=Math.round(w*scale);
    if(canvas.height!==Math.round(h*scale)) canvas.height=Math.round(h*scale);
    g.setTransform(scale,0,0,scale,0,0);
    previousY=scrollY;
    target=end*clamp((previousY-top)/travel);
    request();
  }
  let bypass=false;
  // Never treat an explicit jump as a wheel fling. Native fragment navigation
  // keeps Back, focus order and the no-script fallback consistent.
  function leave(){
    bypass=true;limit=0;
  }
  document.addEventListener('click',e=>{
    const link=e.target.closest('a[href^="#"]');
    if(link && link.hash!=='#paris') leave();
  },true);
  window.addEventListener('hashchange',()=>{
    if(location.hash!=='#paris') leave();
  });
  window.addEventListener('popstate',leave);
  function keyboard(e){
    if(['End','Home','Tab','Escape'].includes(e.key)){
      bypass=true;
      if(live && e.key==='Escape' && !e.defaultPrevented && !document.querySelector('dialog[open],.nim-pop[open]') &&
          scrollY>=top-1 && scrollY<=top+travel+1){
        const exit=scene.querySelector('#packing');
        exit.focus({preventScroll:true});
        exit.scrollIntoView({block:'start',behavior:'instant'});
      }
    }
  }
  function direct(){bypass=false;}
  function onScroll(){
    if(!live) return;
    let y=scrollY;
    const finish=Math.floor(top+travel);
    // Retain overshooting momentum at the exit only while catching up. The user
    // can always go back, use End/Tab or skip with Escape. No wheel interception.
    if(!bypass && y>finish && previousY<=finish+1 && position<end-1 && y>previousY){
      if(!limit) limit=performance.now()+5800;
      if(performance.now()<limit){
        y=finish;
        window.scrollTo({top:y,behavior:'instant'});
      }
    } else if(y<finish-2) limit=0;
    if(!bypass && y<previousY-1 && y>top && y<=finish && target-position>8){
      // A reversal during a long fling should respond on the very next frame.
      y=Math.round(top+travel*Math.max(0,position-1)/end);
      window.scrollTo({top:y,behavior:'instant'});
    }
    if(!bypass && y>previousY+1 && y<finish && y>top && position-target>8){
      y=Math.round(top+travel*Math.min(end,position+1)/end);
      window.scrollTo({top:y,behavior:'instant'});
    }
    previousY=y;
    target=y>=finish?end:end*clamp((y-top)/travel);
    if(!dirty && target===position) return;
    if(bypass || y<top-1 || y>finish+1) position=target;
    request();
  }
  function stop(){
    generation++;loading?.abort();observer?.disconnect();
    cancelAnimationFrame(raf);raf=last=limit=0;
    for(const image of frames.values()) image.close();
    frames.clear();pending.clear();queue=[];slices=[];
    if(!live) return;
    live=false;
    const y=scrollY;
    schedule.append(days);
    journey.classList.remove('live');
    for(const el of [mast,...captions]){el.style.opacity='';el.style.transform='';}
    canvas.width=canvas.height=1;
    if(y>top) window.scrollTo(0,top+Math.max(0,y-top-travel));
  }
  async function start(){
    if(reduced.matches || live) return;
    const run=++generation;
    loading=new AbortController();
    try{
      const resp=await fetch(file,{signal:loading.signal});
      if(!resp.ok) throw Error('Paris');
      const data=await resp.arrayBuffer();
      if(run!==generation) return;
      const view=new DataView(data);
      for(let at=0;at<data.byteLength;){
        const size=8+view.getUint32(at+4,true);
        slices.push(new Uint8Array(data,at,size));at+=size;
      }
      if(slices.length!==147) throw Error('Paris');
      for(const i of [0,146]){
        const image=await createImageBitmap(new Blob([slices[i]],{type:'image/webp'}));
        if(run!==generation){image.close();return;}
        frames.set(i,image);
      }
      if(journey.getBoundingClientRect().bottom<=0){stop();return;}
      live=true;stage.append(days);journey.classList.add('live');
      measure();position=target;
      observer=new ResizeObserver(measure);
      observer.observe(stage);
      observer.observe(scene.previousElementSibling);
      document.fonts.ready.then(measure);
    }catch{ if(run===generation) stop(); }
  }
  window.addEventListener('scroll',onScroll,{passive:true});
  window.addEventListener('keydown',keyboard);
  for(const type of ['wheel','touchstart','pointerdown']) window.addEventListener(type,direct,{passive:true});
  reduced.addEventListener('change',()=>reduced.matches?stop():start());
  window.addEventListener('beforeprint',()=>{if(live)schedule.append(days);});
  window.addEventListener('afterprint',()=>{if(live){stage.append(days);measure();}});
  // Feature links land below the film. Wait for the visitor to return
  // to the opening, where expanding the scene won't move their section.
  const below = ['#packing','#wardrobe','#weather','#events','#share','#travel-edit','#faq'];
  if(below.includes(location.hash) && 'IntersectionObserver' in window){
    const opening = new IntersectionObserver(entries=>{
      if(!entries.some(entry=>entry.isIntersecting)) return;
      opening.disconnect();
      start();
    });
    window.addEventListener('pageshow',()=>{
      requestAnimationFrame(()=>opening.observe(scene.previousElementSibling));
    },{once:true});
  }else start();
})();

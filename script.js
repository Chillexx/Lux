(() => {
  'use strict';
  const canvas = document.getElementById('scene');
  const ctx = canvas.getContext('2d', { alpha: false });
  const world = document.createElement('canvas');
  const c = world.getContext('2d');
  const sprite = document.createElement('canvas');
  sprite.width = 48; sprite.height = 44;
  const a = sprite.getContext('2d');
  const start = document.getElementById('start');
  const screen = document.getElementById('start-screen');
  const ending = document.getElementById('ending');
  const music = document.getElementById('music');
  const musicVolume = .65;
  function updateMusicFade() {
    if (!music.paused) {
      const fadeIn = Math.min(1, music.currentTime / 2);
      const fadeOut = Number.isFinite(music.duration)
        ? Math.min(1, Math.max(0, (music.duration - music.currentTime) / 1.2)) : 1;
      music.volume = musicVolume * Math.min(fadeIn, fadeOut);
    }
  }
  const clamp = x => Math.max(0, Math.min(1, x));
  const smooth = x => { x = clamp(x); return x*x*(3-2*x); };
  const noise = n => { const v = Math.sin(n*127.1+311.7)*43758.5453; return v-Math.floor(v); };
  const R = (g,col,x,y,w,h) => {
    g.fillStyle=col;
    g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));
  };
  function O(g,col,x,y,rx,ry) {
    for (let j=-ry;j<=ry;j++) {
      const d=Math.floor(rx*Math.sqrt(Math.max(0,1-j*j/(ry*ry))));
      R(g,col,x-d,y+j,d*2+1,1);
    }
  }
  function P(g,col,pts) {
    const lo=Math.floor(Math.min(...pts.map(p=>p[1])));
    const hi=Math.ceil(Math.max(...pts.map(p=>p[1])));
    for (let y=lo;y<hi;y++) {
      const xs=[];
      for (let i=0;i<pts.length;i++) {
        const u=pts[i],v=pts[(i+1)%pts.length];
        if ((u[1]<=y && v[1]>y)||(v[1]<=y && u[1]>y))
          xs.push(u[0]+(y-u[1])*(v[0]-u[0])/(v[1]-u[1]));
      }
      xs.sort((m,n)=>m-n);
      for (let i=0;i+1<xs.length;i+=2)
        R(g,col,Math.ceil(xs[i]),y,Math.floor(xs[i+1])-Math.ceil(xs[i])+1,1);
    }
  }
  let W=480,H=270,ground=205,scale=2;
  let playing=false, waiting=false, time=0, wait=0, previous=0, shown=false;
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function resize() {
    const ratio=window.innerWidth/Math.max(1,window.innerHeight);
    H=ratio<1 ? 420 : 270;
    W=Math.max(220,Math.min(1000,Math.round(H*ratio)));
    canvas.width=world.width=W;
    canvas.height=world.height=H;
    ground=Math.round(H*.78);
    scale=2;
    ctx.imageSmoothingEnabled=c.imageSmoothingEnabled=false;
    draw();
  }
  // The same height function positions both the hillside and its trees.
  function heightAt(q,base,amp,phase) {
    return base+amp*(Math.sin(q*.018+phase)*.67+Math.sin(q*.041+phase*2)*.33);
  }
  function hill(base,amp,speed,phase,col,step=2) {
    const shift=time*speed;
    for (let x=0;x<W;x+=step) {
      const y=Math.round(heightAt(x+shift,base,amp,phase)/step)*step;
      R(c,col,x,y,step,H-y);
    }
  }
  function pine(x,y,s,seed) {
    const dark='#123e38', mid='#216447', light='#41905a', bright='#78ae6b';
    O(c,'#21563b',x,y-1,Math.round(s*.48),2);
    R(c,'#59392c',x-2,y-s*.53,4,s*.53);
    R(c,'#a36538',x-1,y-s*.48,2,s*.43);
    const sway=Math.round(Math.sin(time*1.5+seed)*.8);
    x+=sway;
    for (let k=0;k<3;k++) {
      const top=y-s*1.65+k*s*.33, bottom=top+s*.65;
      const half=s*(.28+k*.15);
      P(c,dark,[[x,top],[x-half,bottom-2],[x-half+3,bottom-2],[x-half-2,bottom],[x+half+1,bottom],[x+half-2,bottom-4]]);
      P(c,mid,[[x,top],[x-half+2,bottom-3],[x+half-3,bottom-3]]);
      P(c,light,[[x,top],[x-half+3,bottom-5],[x+1,bottom-5]]);
      R(c,bright,x-half*.58,bottom-6,half*.55,2);
    }
    R(c,'#4c8d4c',x-s*.5,y-2,s*.4,2);
  }
  function broadTree(x,y,s,seed) {
    O(c,'#21563b',x,y-1,Math.round(s*.55),3);
    R(c,'#58372b',x-3,y-s*.9,6,s*.9);
    R(c,'#a36335',x-1,y-s*.75,2,s*.72);
    P(c,'#69402a',[[x-1,y-s*.4],[x-s*.36,y-s*.85],[x-s*.25,y-s*.85],[x+3,y-s*.42]]);
    const sway=Math.round(Math.sin(time*1.3+seed));
    O(c,'#154e3b',x+sway,y-s*1.02,Math.round(s*.65),Math.round(s*.5));
    O(c,'#267548',x-3+sway,y-s*1.18,Math.round(s*.56),Math.round(s*.43));
    O(c,'#449553',x-5+sway,y-s*1.32,Math.round(s*.39),Math.round(s*.29));
    R(c,'#8bb65c',x-s*.4+sway,y-s*1.45,s*.26,2);
    R(c,'#5fa65b',x+s*.12+sway,y-s*1.22,s*.25,2);
    for (let j=0;j<3;j++) {
      const xx=x+Math.round((noise(seed+j+30)-.5)*s*.8);
      const yy=y-s*.9+Math.round(noise(seed+j+90)*s*.13);
      R(c,'#f5a850',xx,yy,2,2);
    }
  }
  function cloud(x,y,s) {
    R(c,'#d97677',x,y+6*s,38*s,3*s);
    R(c,'#f59b83',x+2*s,y+3*s,33*s,4*s);
    R(c,'#ffd29e',x+6*s,y,23*s,5*s);
    R(c,'#ffdfad',x+13*s,y-4*s,12*s,5*s);
    R(c,'#fff0bf',x+14*s,y-4*s,8*s,2*s);
    R(c,'#ffd29e',x+30*s,y+1*s,5*s,4*s);
  }
  const sky=['#17234f','#212d60','#30396f','#414678','#595280','#775e85','#a56683','#d27979','#ef956f','#ffb575','#ffcf86'];
  function skyColor(t) {
    const pos=clamp(t)*(sky.length-1), i=Math.min(sky.length-2,Math.floor(pos));
    const f=pos-i, from=parseInt(sky[i].slice(1),16), to=parseInt(sky[i+1].slice(1),16);
    const channel=shift=>Math.round(((from>>shift)&255)*(1-f)+((to>>shift)&255)*f);
    return 'rgb('+channel(16)+','+channel(8)+','+channel(0)+')';
  }
  const skySteps=Array.from({length:90},(_,i)=>skyColor(i/89));
  function landscape() {
    // Three-pixel bands keep the gradient crisp without visible seams.
    for (let i=0;i<90;i++) {
      const y=Math.floor(i*H/90), next=Math.ceil((i+1)*H/90);
      R(c,skySteps[i],0,y,W,next-y+1);
    }
    const sx=Math.round(W*.79),sy=Math.round(H*.36),r=Math.round(H*.074);
    O(c,'#d87372',sx,sy,r+9,r+9);
    O(c,'#f29469',sx,sy,r+5,r+5);
    O(c,'#ffbf72',sx,sy,r+2,r+2);
    O(c,'#ffe398',sx,sy,r,r);
    R(c,'#fff2bb',sx-r*.55,sy-r*.48,r*.8,2);
    for (let i=0;i<30;i++) {
      const x=noise(i+11)*W,y=8+noise(i+53)*H*.29;
      const tw=Math.floor(time*2+i)%5;
      R(c,'#f5bf9b',x,y,tw===0?3:1,1);
    }
    for (let i=0;i<5;i++) {
      const span=W+140;
      const x=((i*span/5+noise(i+4)*25-time*(3+i%2))%span+span)%span-70;
      cloud(Math.round(x),Math.round(H*(.37+noise(i+29)*.08)),i%2?1:2);
    }
    // Angular distant peaks, with warm light on the sun-facing slopes.
    const shift=time*5, spacing=93;
    R(c,'#654d77',0,H*.64,W,H);
    for (let i=Math.floor(shift/spacing)-2;i<(shift+W)/spacing+2;i++) {
      const x=i*spacing-shift, peak=H*(.42+noise(i+21)*.12);
      const shoulder=8+noise(i+80)*15, spur=30+noise(i+90)*17;
      P(c,'#51466e',[[x-59,H*.66],[x-30,peak+25],[x-19,peak+19],[x-8,peak+shoulder],[x,peak],[x+15,peak+10],[x+spur,peak+21],[x+72,H*.66]]);
      P(c,'#98647b',[[x,peak],[x+15,peak+10],[x+spur,peak+21],[x+72,H*.66],[x+19,peak+29]]);
      P(c,'#c78182',[[x,peak],[x+15,peak+10],[x+26,peak+20],[x+9,peak+14]]);
    }
    hill(H*.63,H*.085,10,3,'#304d61',3);
    hill(H*.68,H*.055,16,5,'#23605b',2);
    const ts=time*24, gap=27, base=H*.73, amp=H*.038, phase=2;
    hill(base,amp,24,phase,'#347844',2);
    for (let i=Math.floor(ts/gap)-1;i<(ts+W)/gap+2;i++) {
      const q=i*gap+noise(i+30)*7, x=Math.round(q-ts);
      // Match the quantized hill surface exactly, then bury the roots slightly.
      const y=Math.round(heightAt(q,base,amp,phase)/2)*2+2;
      const s=13+Math.floor(noise(i+70)*9);
      if (noise(i+40)>.32) pine(x,y,s,i);
      else broadTree(x,y,s,i);
      R(c,'#4c8c48',x-7,y-2,4,2);
      R(c,'#73a650',x+4,y-2,3,2);
    }
    // Foreground verge overlaps the lower roots of the distant grove.
    hill(H*.765,H*.018,34,4,'#489548',2);
    R(c,'#254c32',0,ground-2,W,H-ground+2);
    R(c,'#a3c65e',0,ground-4,W,3);
    R(c,'#6da144',0,ground-1,W,6);
    R(c,'#456535',0,ground+5,W,5);
    R(c,'#304a32',0,ground+10,W,H-ground-10);
    const move=time*66;
    for (let i=Math.floor(move/7)-1;i<(move+W)/7+2;i++) {
      const x=Math.round(i*7-move),n=noise(i+200);
      const b=3+Math.floor(n*5)+(Math.sin(time*3+i)>0?1:0);
      R(c,'#71aa49',x,ground-3-b,2,b);
      R(c,'#b3cf67',x+2,ground-4-b,1,2);
      R(c,'#81ac4b',x+2,ground+1,2,3);
      if (n>.74) {
        const y=ground-9-Math.floor(n*4);
        R(c,'#5c903e',x+4,y,1,ground-y-3);
        R(c,n>.88?'#ff8870':'#ffcf67',x+2,y-2,5,3);
        R(c,'#fff0a0',x+4,y-3,2,2);
      }
      for (let j=0;j<3;j++) {
        const yy=ground+13+Math.floor(noise(i*7+j+80)*Math.max(1,H-ground-14));
        R(c,j===0?'#526b3c':'#263e30',x+Math.floor(noise(i+j+500)*6),yy,2+Math.floor(n*4),2);
      }
    }
    for (let i=0;i<20;i++) {
      const x=(noise(i+800)*W+time*(5+i%4))%W;
      const y=H*.45+noise(i+900)*H*.3+Math.sin(time*1.6+i)*3;
      R(c,'#ffe29a',x,y,i%3===0?2:1,1);
    }
    for (let i=0;i<3;i++) {
      const x=(W*.23+i*17+time*3)%(W+20),y=H*.45+i%2*5;
      const flap=Math.sin(time*5+i)>0?1:-1;
      R(c,'#554260',x,y,3,1);
      R(c,'#554260',x-2,y-flap,2,1);
      R(c,'#554260',x+3,y-flap,2,1);
    }
  }
  function makeLux(pose, state) {
    a.clearRect(0,0,48,44);
    const ink='#272033', white='#fff8e9', shade='#cdbbc9';
    const t=pose*Math.PI/4;
    const running=state==='run', dazed=state==='dazed';
    const stride=running ? Math.sin(t) : 0;
    function leg(hip, swing, back) {
      const kneeX=hip+Math.round(swing*5);
      const kneeY=35-Math.round(Math.max(0,-swing)*2);
      const footX=hip+Math.round(swing*8);
      const footY=41-Math.round(Math.max(0,-swing)*5);
      P(a,ink,[[hip-4,29],[hip+4,29],[kneeX+4,kneeY],[footX+5,footY-2],[footX+4,footY+1],[footX-4,footY+1],[kneeX-4,kneeY+1]]);
      P(a,back?shade:white,[[hip-2,30],[hip+2,30],[kneeX+2,kneeY],[footX+3,footY-2],[footX-3,footY-2],[kneeX-2,kneeY]]);
      R(a,back?'#a999b2':'#e4d2d8',footX-2,footY-2,6,2);
    }
    leg(20,-stride,true);
    leg(27,stride,false);
    O(a,ink,23,28,13,9);
    O(a,shade,24,27,11,8);
    O(a,white,25,26,10,7);
    a.save();
    a.translate(running?2:0,0);
    O(a,ink,23,16,15,11);
    O(a,shade,24,16,13,10);
    O(a,white,25,15,12,9);
    // Orange hair under the goggles and the trailing Santa hat.
    P(a,'#753626',[[8,17],[9,8],[17,5],[29,5],[36,10],[38,17],[33,15],[30,18],[27,13],[21,16],[17,13],[12,20]]);
    P(a,'#df7130',[[10,14],[12,8],[20,6],[30,7],[35,11],[35,15],[31,13],[28,15],[24,11],[19,14],[16,12],[12,17]]);
    R(a,'#ffab50',13,9,5,2);
    R(a,'#ffab50',20,7,6,2);
    const flap=running?Math.round(Math.sin(t*2)*2):2;
    P(a,ink,[[11,8],[13,3],[24,0],[32,2],[36,7],[36,12],[31,8],[22,7]]);
    P(a,'#c73840',[[13,7],[15,3],[24,1],[31,3],[35,8],[34,9],[29,6],[21,6]]);
    P(a,'#ff6051',[[15,5],[23,1],[29,3],[31,5],[23,4]]);
    R(a,'#fff0d6',12,7,20,3);
    R(a,'#cdbcc6',13,10,17,1);
    O(a,ink,35,10+flap,3,4);
    O(a,white,35,9+flap,2,3);
    P(a,ink,[[10,12],[16,10],[28,10],[36,12],[35,16],[30,18],[25,15],[21,18],[14,17]]);
    P(a,'#604572',[[12,13],[17,11],[28,11],[34,13],[32,16],[29,16],[25,13],[20,16],[15,15]]);
    R(a,'#d39cbd',16,12,6,1);
    R(a,'#ffe0bd',28,12,3,1);
    const blink=dazed || (running && Math.floor(time*10)%73===0);
    if (dazed) {
      for (const ex of [20,30]) {
        R(a,ink,ex,20,3,1);
      }
    } else {
      const eyeHeight=blink ? 1 : state==='recover' ? 2 : 3;
      R(a,ink,20,19,3,eyeHeight);
      R(a,ink,30,19,3,eyeHeight);
      if (!blink && eyeHeight===3) { R(a,white,20,19,1,1); R(a,white,30,19,1,1); }
    }
    R(a,'#ed8990',17,22,3,1);
    R(a,ink,25,23,4,2);
    R(a,'#ee8290',26,24,2,1);
    a.restore();
  }
  function draw() {
    R(ctx,'#000000',0,0,W,H);
    if (!playing || waiting) return;
    const runStart=2.55;
    const reveal=smooth((time-runStart-.12)/4.7);
    if (reveal>0) {
      landscape();
      if (reveal>=1) ctx.drawImage(world,0,0);
      else {
        const tile=7, radius=reveal*Math.hypot(W,H)*1.3;
        for (let y=0;y<H;y+=tile) for (let x=0;x<W;x+=tile) {
          const d=Math.hypot(x-W*.3,(y-ground)*.9);
          if (d+noise(x*13+y*7)*11<radius) {
            const w=Math.min(tile,W-x),h=Math.min(tile,H-y);
            ctx.drawImage(world,x,y,w,h,x,y,w,h);
          }
        }
      }
    }
    const fall=1.12, wake=1.95, stand=2.43;
    const x=Math.round(W*.3), p=clamp(time/fall);
    const run=time>=runStart;
    const runTime=Math.max(0,time-runStart);
    const ramp=.65;
    const runDistance=runTime<ramp ? runTime*runTime/(2*ramp) : runTime-ramp/2;
    const phase=runDistance*Math.PI*2*(reduced?1.3:2.2);
    const pose=Math.floor(phase/(Math.PI*2)*8)%8;
    const speed=Math.min(1,runTime/ramp);
    const bob=run ? Math.round(Math.abs(Math.cos(phase))*(reduced?1:3)*speed) : 0;
    const hit=time-fall;
    // Two short ballistic rebounds, each smaller than the last.
    const arc=(start,end,height) => {
      const u=clamp((hit-start)/(end-start));
      return 4*u*(1-u)*height;
    };
    const bounce=arc(.10,.44,11)+arc(.50,.70,3);
    const foot=time<fall ? ground*p*p : ground-bob-bounce;
    // Compress on contact, settle briefly, then ease back to full height.
    const compression=hit<0 ? 0 : hit<.06 ? .21*smooth(hit/.06)
      : hit<.10 ? .21*(1-smooth((hit-.06)/.04))
      : hit<.44 ? 0
      : hit<.47 ? .08*smooth((hit-.44)/.03)
      : hit<.50 ? .08*(1-smooth((hit-.47)/.03))
      : hit<.70 ? 0
      : hit<.80 ? .10*smooth((hit-.70)/.10)
      : time<wake ? .10
      : time<stand ? .10*(1-smooth((time-wake)/(stand-wake)))
      : time<runStart ? .035*Math.sin((time-stand)/(runStart-stand)*Math.PI) : 0;
    const squash=1-compression;
    const state=run ? 'run' : time>=fall && time<wake ? 'dazed'
      : time>=wake && time<stand ? 'recover' : 'ready';
    if (time>=fall) {
      if (reveal<.65) {
        const span=Math.round(52+Math.min(hit,.3)*45+reveal*W);
        R(ctx,'#a3c65e',x-span,ground,span*2,2);
        R(ctx,'#456535',x-span,ground+2,span*2,3);
      }
      O(ctx,'#27452f',x,ground,Math.round(16*scale),2);
      if (hit<.45) for (let i=0;i<12;i++) {
        const life=clamp(hit/.45), dir=i%2?1:-1;
        const dx=x+dir*life*(12+noise(i+20)*35);
        const dy=ground-2-Math.sin(life*Math.PI)*(3+noise(i+4)*11);
        if (life<.85) R(ctx,'#eac582',dx,dy,2,2);
      }
      if (run) for (let i=0;i<7;i++) {
        const life=(time*2+i/7)%1;
        R(ctx,'#eac582',x-12-life*(18+noise(i+5)*25),
          ground-2-Math.sin(life*Math.PI)*(3+noise(i+8)*7),2,2);
      }
    }
    makeLux(pose,state);
    const w=Math.round(48*scale*(2-squash)), h=Math.round(44*scale*squash);
    ctx.drawImage(sprite,Math.round(x-w/2),Math.round(foot-h+2*scale*squash),w,h);
  }
  function tick(now) {
    const dt=previous ? Math.min(.05,(now-previous)/1000) : 0;
    previous=now;
    if (playing) {
      updateMusicFade();
      if (waiting) {
        wait+=dt;
        if (wait>=.75) { waiting=false; time=0; }
      } else {
        time+=dt;
        if (!shown && time>=7.93) { shown=true; ending.hidden=false; }
      }
      draw();
    }
    requestAnimationFrame(tick);
  }
  start.addEventListener('click', () => {
    if (playing) return;
    playing=true; waiting=true; wait=0; time=0; shown=false;
    music.volume=0;
    const playback=music.play();
    if (playback) playback.catch(() => { /* Playback may be blocked by browser settings. */ });
    screen.classList.add('departing');
    start.disabled=true;
    window.setTimeout(() => { screen.hidden=true; }, 320);
  });
  window.addEventListener('resize',resize);
  document.addEventListener('visibilitychange',() => { previous=0; });
  resize();
  requestAnimationFrame(tick);
})();

(() => {
  'use strict';
  const {paint,blocks,atlas,tile,dx,dy,K}=PixelCity;
  const {visited,projects}=Galeria;
  const {min,max,abs,cos,sin,PI,round,hypot,atan2}=Math;
  const clamp=(n,a,b)=>min(b,max(a,n));
  const $=s=>document.getElementById(s);
  const city=$('city'), stage=$('stage'), drive=$('drive'), routeBox=$('destination'), enter=$('enter'), map=$('map-modal');
  const ctx=city.getContext('2d',{alpha:false});
  const player={x:23,y:96,angle:0,fast:false};
  const keys=new Set(), directions={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down',a:'left',d:'right',w:'up',s:'down'};
  const prefersStill=matchMedia('(prefers-reduced-motion: reduce)');
  const spots=blocks.filter(b=>b.id!=null);
  const title=b=>b.id==='garagem'?'Garagem':projects[b.id].title;
  const padButtons=[...document.querySelectorAll('.pad button')];
  let free=false, paused=prefersStill.matches, dirty=true, route=null, nearby=null;
  let w,h,z,originX,originY,portrait,t=0,scrollPos=0,tripLength=1;
  let previous,originalButton,landing=0,lastDraw=0,inView=true;
  const updatePause=()=>{
    const btn=$('pause-motion');
    btn.setAttribute('aria-pressed',String(paused));
    btn.title=paused?'Retomar animações':'Pausar animações';
    btn.setAttribute('aria-label',btn.title);
    btn.querySelector('use').setAttribute('href',paused?'#play':'#pause');
    document.body.classList.toggle('still',paused);
    dirty=true;
  };
  $('pause-motion').onclick=()=>{paused=!paused;updatePause()};
  updatePause();
  function resize(){
    w=stage.clientWidth;h=stage.clientHeight;
    if(!w||!h)return;
    portrait=matchMedia('(max-width: 760px) and (orientation: portrait)').matches;
    city.width=w;city.height=h;
    z=free?clamp(min(w/535,h/395),.92,2.6):portrait?min(w/358,h/686):min(w/822,h/448);
    // Mantém uma margem de cenário mesmo em janelas panorâmicas.
    z=max(z,w/(free?710:1040),h/980);
    tripLength=$('passagem').offsetHeight-stage.clientHeight*.74;
    dirty=true;
  }
  new ResizeObserver(resize).observe(stage);
  window.addEventListener('resize',resize);
  new IntersectionObserver(([e])=>{inView=e.isIntersecting;dirty=true}).observe(stage);
  atlas.forEach(img=>img.addEventListener('load',()=>dirty=true));
  addEventListener('scroll',()=>dirty=true,{passive:true});
  resize();

  function scrollCamera(dt){
    const target=clamp(scrollY/tripLength,0,1);
    scrollPos=paused?target:scrollPos+(target-scrollPos)*(1-Math.exp(-dt*12));
    if(abs(target-scrollPos)<.0004)scrollPos=target;
    const distance=scrollPos*745;
    const corner=clamp((distance-606)/45,0,1)*PI*.5;
    player.x=23+28*(1-cos(corner))+max(0,distance-651);
    player.y=96-min(distance,606)-28*sin(corner);
    player.angle=corner;
    player.fast=false;
    const anchor=portrait?w*.33:w*.655;
    const horizon=portrait?h*(h<630?.735:.712):h*.462;
    originX=anchor-max(0,player.x-23)*z*.53;
    originY=horizon+((96-player.y)*.97+scrollPos*4)*z;
    if(portrait)originY=horizon+((96-player.y)*.94-10*scrollPos)*z;
  }

  // O carro desliza ao longo do meio-fio. Nas esquinas, virar já no
  // início da faixa de pedestres ajuda a dirigir com o controle de toque.
  const rx=x=>clamp(round(x/dx),-1,1)*dx;
  const ry=y=>clamp(round(y/dy),-3,1)*dy;
  const allowed=(x,y)=>x>=-dx-28&&x<=dx+28&&y>=-3*dy-28&&y<=dy+28&&
    (abs(x-rx(x))<=K-17||abs(y-ry(y))<=K-17);
  function turn(direction,dt) {
    const delta=direction-player.angle;
    player.angle+=atan2(sin(delta),cos(delta))*min(1,dt*14);
  }
  function controls(dt){
    let ax=Number(keys.has('right'))-Number(keys.has('left'));
    let ay=Number(keys.has('down'))-Number(keys.has('up'));
    player.fast=false;
    if(!ax&&!ay)return;
    const speed=keys.has('shift')?248:139;
    const speedScale=speed*dt/hypot(ax,ay);
    if(ax&&!ay&&abs(player.y-ry(player.y))>31&&abs(player.y-ry(player.y))<=51)
      player.y+=clamp(ry(player.y)-player.y,-speedScale,speedScale);
    if(ay&&!ax&&abs(player.x-rx(player.x))>31&&abs(player.x-rx(player.x))<=51)
      player.x+=clamp(rx(player.x)-player.x,-speedScale,speedScale);
    const x=player.x+ax*speedScale,y=player.y+ay*speedScale;
    if(allowed(x,player.y))player.x=x;
    if(allowed(player.x,y))player.y=y;
    turn(atan2(ax,-ay),dt);
    player.fast=keys.has('shift');
  }
  function endRoute() {
    route=null;routeBox.hidden=true;dirty=true;
  }
  function openStop(b) {
    if(!b)return;
    endRoute();clearKeys();
    if(b.id==='garagem'){exit(true);return}
    Galeria.open(b.id);
  }
  function clearKeys(){
    keys.clear();
    for(const b of padButtons)b.classList.remove('pressed');
    dirty=true;
  }

  // A malha ortogonal permite calcular o trajeto apenas com o cruzamento
  // mais próximo, a avenida de destino e a posição da porta.
  function travel(b){
    if(!b||!free)return;
    if(map.open)map.close();
    clearKeys();
    const x=player.x,y=player.y, roadX=rx(x),roadY=ry(y), points=[];
    const add=(a,b)=>points.push({x:a,y:b});
    const onHorizontal=abs(roadY-y)<=31;
    if(!onHorizontal||roadY!==ry(b.y)){
      let avenue=roadX;
      if(onHorizontal){
        avenue=[-dx,0,dx].sort((p,q)=>(abs(p-x)+abs(p-b.x))-(abs(q-x)+abs(q-b.x)))[0];
        add(avenue,y);
      }else add(roadX,y);
      add(avenue,b.y);
    } else add(x,b.y);
    add(b.x,b.y);
    route={points,stop:b};dirty=true;
    routeBox.hidden=false;$('route-label').textContent='Destino · '+title(b);
    Radio8.fx('start');
  }
  function follow(dt) {
    const point=route.points[0],a=point.x-player.x,b=point.y-player.y;
    const len=hypot(a,b),speed=210*dt;
    if(len>1)turn(atan2(a,-b),dt);
    if(len<=speed){
      player.x=point.x;player.y=point.y;
      route.points.shift();
      if(!route.points.length){
        const goal=route.stop;endRoute();Radio8.fx('arrive');openStop(goal);
      }
      return;
    }
    player.x+=a/len*speed;player.y+=b/len*speed;
  }
  routeBox.querySelector('button').onclick=endRoute;
  function driveCamera(dt) {
    if(route)follow(dt); else controls(dt);
    if(!free)return;
    // Mantém o limite da cidade dentro do fundo desenhado.
    originX=w/2-clamp(player.x,-dx*2+w*.5/z,dx*2-w*.5/z)*z;
    originY=h*.55-clamp(player.y,-dy*4+h*.55/z,dy*2-h*.45/z)*z;
    const close=route?null:spots.find(b=>abs(player.x-b.x)<89&&abs(player.y-b.y)<56);
    if(close!==nearby){
      nearby=close;enter.hidden=!nearby;
      drive.classList.toggle('near',!!nearby);
      if(nearby){
        enter.textContent='Entrar · '+title(nearby);
        Radio8.fx('arrive');
      }
    }
  }
  function render(){
    originX=round(originX);originY=round(originY);
    ctx.setTransform(1,0,0,1,0,0);
    ctx.fillStyle='#171824';ctx.fillRect(0,0,w,h);
    ctx.setTransform(z,0,0,z,originX,originY);
    paint(ctx,{left:-originX/z,top:-originY/z,right:(w-originX)/z,bottom:(h-originY)/z},t,player,free,visited);
    dirty=false;
  }
  function frame(now){
    requestAnimationFrame(frame);
    if(document.hidden||(!inView&&!free)||map.open||$('detail').open){previous=now;return}
    if(!dirty&&now-lastDraw<(free?14:32))return;
    const dt=clamp((now-(previous??now-16))/1000,.001,.052);
    previous=lastDraw=now;
    if(!dirty&&paused&&!route&&!keys.size)return;
    if(!paused)t+=dt;
    if(free)driveCamera(dt);else scrollCamera(dt);
    render();
  }
  requestAnimationFrame(frame);

  const outside=[$('passagem'),$('projetos'),$('contato')];
  function start(btn){
    originalButton=btn;
    free=true;landing=scrollY;city.style.cursor='';
    player.x=23;player.y=96;player.angle=0;player.fast=false;
    document.body.classList.add('driving');
    outside.forEach(section=>section.inert=true);
    drive.hidden=false;$('exit').focus({preventScroll:true});
    resize();Radio8.fx('start');
  }
  function exit(toGarage=false){
    if(!free)return;
    free=false;clearKeys();endRoute();nearby=null;
    enter.hidden=drive.hidden=true;drive.classList.remove('near');
    outside.forEach(section=>section.inert=false);
    document.body.classList.remove('driving');resize();
    if(toGarage){
      location.hash='projetos';
      $('projetos').scrollIntoView({behavior:'instant'});
      $('cards').firstElementChild.focus({preventScroll:true});
    }else{
      scrollTo({top:landing,behavior:'instant'});originalButton.focus({preventScroll:true});
    }
    scrollPos=clamp(scrollY/tripLength,0,1);
  }
  document.querySelectorAll('.explore').forEach(btn=>btn.onclick=()=>start(btn));
  document.querySelectorAll('#topbar a').forEach(a=>a.addEventListener('click',()=>exit()));
  $('exit').onclick=()=>exit();
  $('to-garage').onclick=()=>exit(true);
  enter.onclick=()=>openStop(nearby);

  function mapOpen(){
    clearKeys();
    const layout=$('mini-map');
    layout.replaceChildren();
    spots.forEach(b=>{
      const slot=document.createElement('button');
      const img=document.createElement('canvas');
      img.width=270;img.height=174;
      tile(img.getContext('2d'),b.tile,0,0,270,174);
      const label=document.createElement('span');
      label.textContent=title(b)+(visited.has(b.id)?' ✓':'');
      slot.append(img,label);slot.onclick=()=>travel(b);
      layout.append(slot);
    });
    map.showModal();
  }
  map.querySelector('.close').onclick=()=>map.close();
  map.onclick=e=>{
    if(e.target===map&&!(e.offsetX>=0&&e.offsetX<=map.clientWidth&&e.offsetY>=0&&e.offsetY<=map.clientHeight))map.close();
  };
  $('show-map').onclick=mapOpen;
  for(const modal of [map,$('detail')])modal.addEventListener('close',()=>{clearKeys();dirty=true});

  function keydown(e){
    if(!free||map.open||$('detail').open||e.ctrlKey||e.altKey||e.metaKey)return;
    const k=e.key.length===1?e.key.toLowerCase():e.key;
    const dir=directions[k]|| (k==='Shift'?'shift':'');
    if(dir){
      e.preventDefault();endRoute();
      keys.add(dir);dirty=true;
      padButtons.find(b=>b.dataset.dir===dir)?.classList.add('pressed');
    }else if(!e.repeat){
      if(k==='Escape')route?endRoute():exit();
      if(k==='e')openStop(nearby);
      if(k==='m')mapOpen();
      if(k==='g')exit(true);
      if(k==='h')Radio8.fx('horn');
    }
  }
  addEventListener('keydown',keydown);
  addEventListener('keyup',e=>{
    const dir=directions[e.key]||directions[e.key.toLowerCase()]||(e.key==='Shift'?'shift':'');
    if(!dir)return;
    keys.delete(dir);dirty=true;
    padButtons.find(b=>b.dataset.dir===dir)?.classList.remove('pressed');
  });
  addEventListener('blur',clearKeys);
  for(const b of padButtons){
    const dir=b.dataset.dir;
    b.onpointerdown=e=>{
      b.setPointerCapture(e.pointerId);endRoute();
      keys.add(dir);b.classList.add('pressed');dirty=true;
    };
    b.onlostpointercapture=()=>{keys.delete(dir);b.classList.remove('pressed');dirty=true};
    b.onclick=e=>{if(!e.detail){endRoute();keys.add(dir);controls(.12);keys.delete(dir);dirty=true}};
  }
  function hit(e){
    const rect=city.getBoundingClientRect(),x=(e.clientX-rect.left-originX)/z,y=(e.clientY-rect.top-originY)/z;
    return spots.find(b=>x>b.i*dx+K&&x<(b.i+1)*dx-K&&y>b.j*dy+K&&y<(b.j+1)*dy-K||hypot(b.x-x,b.y-28-y)<19);
  }
  city.onpointermove=e=>{city.style.cursor=free&&hit(e)?'pointer':''};
  city.onclick=e=>{if(free)travel(hit(e))};
})();

// Letras desenhadas em uma grade de nove pontos. O texto permanece no HTML.
(() => {
  'use strict';
  const font = {
    A:'M0 9V2H1V1H2V0H6V1H7V2H8V9H6V6H2V9ZM2 2V4H6V2Z',
    B:'M0 0H7V1H8V4H7V5H8V8H7V9H0ZM2 2V4H6V2ZM2 5V7H6V5Z',
    D:'M0 0H6V1H7V2H8V7H7V8H6V9H0ZM2 2V7H5V6H6V3H5V2Z',
    E:'M0 0H8V2H2V3.5H7V5.5H2V7H8V9H0Z',
    F:'M0 0H8V2H2V4H7V6H2V9H0Z',
    G:'M1 0H8V2H2V7H6V5H4V4H8V9H1V8H0V1H1Z',
    I:'M0 0H5V2H3.5V7H5V9H0V7H1.5V2H0Z',
    L:'M0 0H2V7H7V9H0Z',
    M:'M0 0H3V1H4V2H5V1H6V0H9V9H7V3H6V4H5.5V5H3.5V4H3V3H2V9H0Z',
    O:'M1 0H7V1H8V8H7V9H1V8H0V1H1ZM2 2V7H6V2Z',
    R:'M0 0H7V1H8V5H7V6H6V7H7V8H8V9H5.5V8H4.5V7H3.5V6H2V9H0ZM2 2V4H6V2Z',
    S:'M1 0H8V2H2V3.5H7V4.5H8V8H7V9H0V7H6V5.5H1V4.5H0V1H1Z',
    T:'M0 0H8V2H5V9H3V2H0Z',
    U:'M0 0H2V7H6V0H8V8H7V9H1V8H0Z',
    Y:'M0 0H2V3H3V4H5V3H6V0H8V4H7V5H6V6H5V9H3V6H2V5H1V4H0Z'
  };
  for (const label of document.querySelectorAll('[data-pixel]')) {
    const word = label.textContent;
    let x = 0, paths = '';
    for (const char of word.toUpperCase()) {
      if (char === ' ') { x += 4; continue; }
      paths += '<path transform="translate('+x+')" d="'+font[char]+'"/>';
      x += ({I:5,L:7,M:9}[char] || 8) + 1;
    }
    label.innerHTML = '<span class="sr">'+word+'</span><svg aria-hidden="true" viewBox="0 0 '+(x-1)+' 9" fill-rule="evenodd">'+paths+'</svg>';
    if (label.parentNode.tagName === 'H1') label.style.width = ((x-1)/67*100)+'%';
  }

  const canvas = (w,h) => {
    const surface = document.createElement('canvas');
    surface.width = w; surface.height = h;
    return surface.getContext('2d');
  };
  const box = (ctx,x,y,w,h,c) => {ctx.fillStyle=c;ctx.fillRect(x,y,w,h)};
  const glow = (ctx,x,y,r,color,strength=1) => {
    const light=ctx.createRadialGradient(x,y,0,x,y,r);
    light.addColorStop(0,color);light.addColorStop(1,color.slice(0,7)+'00');
    ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=strength;
    box(ctx,x-r,y-r,r*2,r*2,light);ctx.restore();
  };
  const {PI,round,sin,abs,floor,hypot} = Math;
  // Coordenadas do mundo medidas a partir do cruzamento da avenida principal.
  const W=270,H=174,S=96,dx=W+S,dy=H+S,K=S/2;
  const blocks=[
    {i:-1,j:-1,tile:0,id:0,x:-180,y:-25},{i:0,j:-1,tile:1,id:1,x:143,y:-25},
    {i:-1,j:0,tile:2,id:2,x:-192,y:245},{i:0,j:0,tile:3,id:3,x:183,y:245},
    {i:-1,j:-2,tile:4},{i:0,j:-2,tile:5},{i:-1,j:-3,tile:6},
    {i:0,j:-3,tile:7,id:4,x:140,y:-565}
  ];
  const atlas=[new Image(),new Image()];
  atlas[0].src='assets/bairros.webp';atlas[1].src='assets/garagem.webp';
  function tile(ctx,n,x,y,w,h) {
    const a=atlas[n>>2], p=n%4;
    if(!a.naturalWidth) return;
    ctx.save();ctx.translate(x,y);ctx.beginPath();
    const k=w*.027;
    ctx.moveTo(k,0);ctx.lineTo(w-k,0);ctx.lineTo(w,k);
    ctx.lineTo(w,h-k);ctx.lineTo(w-k,h);ctx.lineTo(k,h);ctx.lineTo(0,h-k);ctx.lineTo(0,k);ctx.closePath();
    ctx.clip();
    ctx.drawImage(a,p%2?779:10,p>1?522:18,746,p>1?486:480,0,0,w,h);
    ctx.restore();
  }
  let seed=7421;
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);

  // Asfalto, faixas desgastadas, reflexos e bueiros são feitos uma só vez.
  function street(ctx,vertical,length) {
    ctx.save();if(vertical)ctx.rotate(-PI/2);
    const start=vertical?-length:0, end=start+length;
    for(const sign of [-1,1]){
      const y=sign*46;
      box(ctx,start,y-2,length,4,'#101122a8');
      box(ctx,start,y,length,1,'#61607573');
      for (const lane of [15,31]){
        box(ctx,start,lane*sign-3,length,6,'#11112235');
        box(ctx,start,lane*sign,length,1,'#13142436');
      }
      for(const x of [start+37,end-54]){
        box(ctx,x,y-sign*2-3,15,6,'#10121e');
        for(let j=1;j<15;j+=3)box(ctx,x+j,y-sign*2-2,1,4,'#47475d');
      }
      for(const edge of [start,end-15]){
        for(let offset=5;offset<42;offset+=10){
          const py=sign>0?offset:-offset-5;
          box(ctx,edge,py,15,5,'#171622');
          box(ctx,edge,py,14,4,'#e1d9c9ca');
          box(ctx,edge+1,py,12,1,'#eee9d6a1');
          for(let t=0;t<9;t++)box(ctx,edge+floor(random()*14),py+floor(random()*4),1,1,'#42405677');
        }
      }
    }
    const count=vertical?4:7;
    for(let k=0;k<count;k++){
      const x=round(start+31+(length-62)*(k+.5)/count)-9;
      box(ctx,x,-1,18,3,'#77492e');box(ctx,x,-1,18,2,'#d6a647');box(ctx,x,-1,14,1,'#f1c871');
      for(let t=0;t<4;t++)box(ctx,x+floor(random()*17),floor(random()*2)-1,1,1,'#61504e');
    }
    box(ctx,start+19,4,2,37,'#d7d0c388');box(ctx,end-21,-41,2,37,'#d7d0c388');
    ctx.restore();
  }
  function reflection(ctx,x,y,w,hex,dir=1) {
    ctx.save();ctx.globalCompositeOperation='lighter';
    for(let j=0;j<62;j++){
      const depth=j/62;
      for(let line=0;line<5;line++){
        const offset=(random()-.5)*w;
        ctx.globalAlpha=(1-depth)*(.05+random()*.17)*(1-abs(offset/w));
        box(ctx,round(x+offset),y+dir*j,round(3+random()*w*.38),1,hex);
      }
    }
    ctx.restore();
  }
  function roads() {
    const ctx=canvas(dx*4,dy*6);
    const {width:w,height:h}=ctx.canvas;
    box(ctx,0,0,w,h,'#25253a');
    const asphalt=['#15152475','#19192c61','#54496351','#48496447','#81728729','#968cad20','#0d102352'];
    for(let n=0;n<w*h*.32;n++)box(ctx,floor(random()*w),floor(random()*h),1+floor(random()*3),1,asphalt[floor(random()*asphalt.length)]);
    ctx.translate(dx*2,dy*4);
    for(let i=-2;i<=2;i++)for(let j=-4;j<=2;j++){
      ctx.save();ctx.translate(i*dx,j*dy);
      ctx.save();ctx.translate(K,0);street(ctx,false,W);ctx.restore();
      ctx.save();ctx.translate(0,K);street(ctx,true,H);ctx.restore();
      // Pequenas tampas de ferro e marcas de reparos na pista.
      for(const [x,y] of [[-30,-12],[K+90,-13],[11,K+78]]){
        ctx.fillStyle='#141627';ctx.beginPath();ctx.arc(x,y,5,0,PI*2);ctx.fill();
        box(ctx,x-3,y-2,6,5,'#353449');
        for(let k=-2;k<4;k+=2)box(ctx,x+k,y-2,1,5,'#1d1d31');
        box(ctx,x-2,y-4,4,1,'#57536c');
      }
      const lamps=[['#16b4c7','#ffd072'],['#fe24bf','#ffb031'],['#ffab4e','#41ffed'],['#fbaf54','#ffaa32'],['#ffda6a','#ff7935'],['#ebbb44','#ffd245'],['#ff4335','#ffac42'],['#b6fd39','#59bcee']];
      const n=blocks.find(b=>b.i===i&&b.j===j)?.tile??4;
      reflection(ctx,K+78,K+H,85,lamps[n][0]);
      reflection(ctx,K+207,K+H,50,lamps[n][1]);
      reflection(ctx,K+150,K,138,'#8471c5',-1);
      reflection(ctx,K+10,K+H,30,'#ffc474');
      glow(ctx,K+82,K+H+3,73,lamps[n][0],.18);
      glow(ctx,K+217,K+H+6,62,lamps[n][1],.14);
      glow(ctx,K,K+H,40,'#ffa355',.19);
      box(ctx,K-1,K-1,W+2,H+3,'#101223');
      ctx.restore();
    }
    return ctx;
  }

  const floorArt=roads().canvas;
  // Carroceria, vidros, aerofólio e luzes. A frente do sprite aponta para o norte.
  const bodies=[
    ['#c1fc21','#feff93','#75bc10','#4a6910'],['#ffc427','#fff088','#f18304','#984419'],
    ['#f3ebd0','#fffeec','#9692b2','#644c6b'],['#ec4464','#ff8f78','#bd2545','#75244a'],
    ['#4676ef','#78cfff','#3651af','#32316d']
  ];
  function makeCar(n) {
    const p=canvas(28,46),[body,top,side,shade]=bodies[n],dark='#080a19',glass='#151932';
    const r=(x,y,w,h,c)=>box(p,x,y,w,h,c);
    r(5,0,18,45,dark);r(3,2,22,41,dark);
    for(const x of [1,23])for(const y of [6,31])r(x,y,4,9,dark);
    r(4,4,20,37,shade);r(6,1,16,42,side);r(5,3,18,38,body);
    r(6,2,16,2,top);r(8,1,12,1,top);
    for(const x of [4,19]){
      r(x,3,5,3,dark);r(x,3,5,2,'#fffcd5');
      r(x+1,2,3,1,'white');
    }
    r(6,6,16,1,side);r(6,7,2,6,top);r(21,7,1,6,side);
    r(10,8,8,1,side);r(10,9,8,1,top);
    r(6,13,16,23,dark);r(8,12,12,2,dark);r(6,14,16,5,glass);
    r(8,13,12,1,'#575c85');r(7,14,14,1,'#373c60');r(8,15,5,2,'#585a88');r(6,17,4,1,'#585a88');
    r(16,15,4,1,'#393451');
    r(8,19,12,11,body);r(9,19,10,2,top);r(9,21,1,7,top);
    r(18,21,2,8,side);r(9,28,10,2,side);
    r(8,31,12,4,glass);r(9,32,10,1,'#4a527d');r(10,34,8,1,'#2b3159');
    for(const x of [3,23]){
      r(x,16,2,17,body);r(x-1,16,4,3,dark);r(x-1,16,4,1,body);
      r(x,22,1,10,top);r(x,24,2,1,side);
    }
    if(n===1){
      r(8,21,12,6,dark);r(9,22,10,4,'#fff8cc');
      for(let j=9;j<19;j+=3)r(j,23,2,2,'#4b3140');
    }
    if(n===0) {
      r(2,36,24,4,dark);r(3,36,22,1,top);r(3,37,22,1,body);
    }
    r(4,40,20,4,dark);r(5,40,6,3,'#fa2547');r(17,40,6,3,'#fa2547');
    r(5,41,6,1,'#ffedb9');r(17,41,6,1,'#ffedb9');
    r(12,41,4,2,'#fff4d2');r(6,44,16,1,shade);
    r(5,44,3,1,'#a2a0bb');r(20,44,3,1,'#a2a0bb');
    return p.canvas;
  }
  const cars=bodies.map((_,i)=>makeCar(i));
  function avenue(ctx,x,y,name) {
    const ink='#0a0c22';
    box(ctx,x+4,y+5,3,17,ink);box(ctx,x+5,y+5,1,16,'#828195');
    box(ctx,x+1,y+20,9,2,ink);
    box(ctx,x-1,y-1,77,14,ink);
    box(ctx,x,y,75,12,'#d3e7f6');box(ctx,x+1,y+1,73,10,'#174689');
    ctx.fillStyle='#f6fbff';ctx.textAlign='center';
    ctx.font='bold 8.6px monospace';ctx.fillText(name,x+37,y+9);
  }
  function bus(ctx,x,y) {
    ctx.save();ctx.translate(round(x),round(y));
    const rect=(x,y,w,h,c)=>box(ctx,x,y,w,h,c);
    const ink='#0a0a22', red='#c83443', white='#f8e9c6';
    glow(ctx,-47,4,28,'#ffc477',.25);glow(ctx,47,5,18,'#f43238',.45);
    rect(-46,-11,94,27,ink);rect(-47,-7,96,21,ink);
    rect(-45,-10,91,18,white);
    rect(-44,-11,88,2,'#fff7d3');rect(-40,-9,80,1,'#dfbd8b');
    rect(-41,-8,80,5,'#e5ca99');rect(-36,-8,38,1,'#feecbf');
    for(const pos of [-29,19]){
      rect(pos,-10,13,6,'#a98e78');rect(pos,-11,12,5,'#d9c2a6');
      for(let i=1;i<12;i+=2)rect(pos+i,-9,1,3,'#9e8d86');
    }
    rect(-45,-1,91,10,ink);
    for(let i=-44;i<44;i+=9){
      rect(i,0,8,8,'#24213e');rect(i,0,8,2,'#555781');rect(i+1,1,1,5,'#4c4964');
      if(i===-35||i===28)rect(i,0,8,2,'#ffc44a');
    }
    rect(-45,8,91,6,red);rect(-44,8,90,1,'#ff6870');
    rect(-45,13,90,1,'#892944');rect(-47,12,5,2,'#ededcb');rect(44,10,2,3,'#ffc289');
    rect(-20,6,40,8,ink);ctx.fillStyle=white;ctx.textAlign='center';ctx.font='bold 6px monospace';ctx.fillText('CENTRO',0,12);
    for(const x of [-30,30]){
      rect(x-6,10,12,7,ink);rect(x-4,11,8,7,'#15152a');
      rect(x-3,12,6,5,'#645d71');rect(x-2,13,4,3,'#2a2938');
    }
    glow(ctx,-46,11,9,'#ffffa3',.7);glow(ctx,46,11,7,'#ff3321',.68);
    ctx.restore();
  }
  function paintCar(ctx,x,y,angle,color,moving=false) {
    ctx.save();ctx.translate(round(x),round(y));ctx.rotate(angle);
    if(color)ctx.scale(.86,.86);
    const beam=ctx.createLinearGradient(0,-84,0,-19);
    beam.addColorStop(0,'rgba(240,255,207,0)');beam.addColorStop(.75,'rgba(250,255,200,.22)');beam.addColorStop(1,'rgba(255,255,215,.56)');
    for(const side of [-1,1]){
      const x=side*8;
      ctx.fillStyle=beam;ctx.beginPath();ctx.moveTo(x-3,-19);ctx.lineTo(x-14,-84);ctx.lineTo(x+14,-84);ctx.lineTo(x+3,-19);ctx.fill();
      glow(ctx,x,-22,16,'#fffdc3',.38);glow(ctx,x,21,18,'#fa1e26',.64);
      if(moving)box(ctx,x-1,19,3,16,'#ff2d3b65');
    }
    if(!color)glow(ctx,0,1,37,'#beff10',.22);
    box(ctx,-14,-19,29,42,'#06071f66');
    ctx.imageSmoothingEnabled=false;
    ctx.drawImage(cars[color],-14,-23);
    for(const side of [-1,1]){
      glow(ctx,side*8,-20,6,'#ffffdf',.8);glow(ctx,side*8,19,7,'#ff3112',.65);
    }
    ctx.restore();
  }
  function person(ctx,x,y,n,t){
    const shirt=['#f56274','#49d899','#fbae41','#6cb7ff','#fcdb96','#e573ce'][n%6];
    const skin=['#ffc285','#d58b65','#9d6148'][n%3];
    ctx.save();ctx.translate(round(x),round(y));
    const r=(x,y,w,h,c)=>box(ctx,x,y,w,h,c);
    const step=floor(t*5+n)%2, dark='#0e0a22';
    r(-5,-2,11,3,'#08091a90');
    r(-3,-6,2,5+step,dark);r(1,-6,2,6-step,dark);
    r(-3,-1+step,2,1,'#e9cab9');r(1,-step,2,1,'#ecdedd');
    r(-4,-11,8,7,dark);r(-3,-10,6,5,shirt);r(-4,-8,1,3,skin);r(3,-8,1,3,skin);
    r(-3,-16,6,6,dark);r(-2,-17,4,2,dark);r(-2,-14,4,4,skin);
    r(-2,-13,1,1,dark);r(1,-13,1,1,dark);r(-3,-16,5,1,'#564064');
    if(n%2){ r(-3,-17,6,2,shirt);r(-3,-15,8,1,shirt); }
    ctx.restore();
  }
  function signal(ctx,x,y,green) {
    const c=green?'#40ff9c':'#ff4948';
    box(ctx,x-2,y-17,4,18,'#111022');box(ctx,x-1,y-17,1,18,'#54516a');
    box(ctx,x-4,y-1,8,2,'#18132b');box(ctx,x-5,y-26,10,15,'#0e0f1f');
    box(ctx,x-3,y-24,6,5,green?'#4f263a':c);box(ctx,x-3,y-18,6,5,green?c:'#1e3440');
    glow(ctx,x,green?y-16:y-22,17,c,.45);
  }

  // Marcador do jogador, sem depender das fontes da máquina.
  function flag(ctx,x,y,text,color='#c4fa38'){
    const w=text==='P1'?22:16, h=15;
    ctx.save();ctx.translate(round(x),round(y));ctx.fillStyle='#0b0d19';
    ctx.fillRect(-w/2-1,-h-1,w+2,h+2);ctx.fillRect(-4,0,8,4);ctx.fillRect(-2,4,4,2);
    ctx.fillStyle=color;ctx.fillRect(-w/2,-h,w,h);ctx.fillRect(-3,0,6,2);ctx.fillRect(-1,2,2,2);
    ctx.fillStyle='#10140c';
    if(text==='P1'){
      ctx.fillRect(-7,-12,2,9);ctx.fillRect(-5,-12,4,2);ctx.fillRect(-5,-8,4,2);ctx.fillRect(-2,-11,2,4);
      ctx.fillRect(4,-12,2,9);ctx.fillRect(2,-11,2,2);ctx.fillRect(2,-5,6,2);
    }else{
      ctx.font='bold 12px monospace';ctx.textAlign='center';ctx.fillText(text,0,-3);
    }
    ctx.restore();
  }

  function paint(ctx,bounds,t,player,driving,visited) {
    const {left:l,top:u,right:r,bottom:d}=bounds;
    const visible=(x,y,m=65)=>x>=l-m&&x<=r+m&&y>=u-m&&y<=d+m;
    ctx.imageSmoothingEnabled=true;
    ctx.drawImage(floorArt,-2*dx,-4*dy);
    for(let i=-2;i<2;i++)for(let j=-4;j<2;j++){
      const x=i*dx+K, y=j*dy+K;
      if(x>r||x+W<l||y>d||y+H<u)continue;
      const block=blocks.find(b=>b.i===i&&b.j===j);
      const n=block?.tile??(i+j+6)%3+4;
      tile(ctx,n,x,y,W,H);
      if(!block){box(ctx,x,y,W,H,'#151523a0');continue}
      if(i===0&&j===0)avenue(ctx,x+11,y-2,'AV. PAULISTA');
      if(i===0&&j===-1)avenue(ctx,x+11,y-2,'R. AUGUSTA');
      if(i===0&&j===-2)avenue(ctx,x+11,y-2,'R. BELA CINTRA');
      if(n===1){
        glow(ctx,x+90,y+41,59,'#ff18c5',.11+.06*sin(t*2));
        glow(ctx,x+97,y+147,49,'#fa16ff',.15);
      }
      if(n===5)glow(ctx,x+W*.5,y+94,45,'#10ffff',.24+.07*sin(t*5));
      if(n===7)glow(ctx,x+W*.5,y+55,70,'#a9fc20',.18+.06*sin(t*4));
      for(let p=0;p<3;p++){
        const f=sin(t*(.23+.03*p)+n*6+p*18.4);
        person(ctx,x+45+82*p+f*28,y+H-11+(p%2)*4,n+p,t);
      }
      if(n===3) {
        person(ctx,x+124+sin(t)*15,y+108,1,t);
        person(ctx,x+147+sin(t*.97)*18,y+81,2,t);
        box(ctx,x+129+round(sin(t)*15),y+101-round(abs(sin(t*5))*6),4,4,'#ff8d17');
      }
      if(n===0||n===1||n===2||n===6)glow(ctx,x+16,y+H-62,29,'#ffa12a',.28+.04*sin(t*3));
    }
    for(let i=-1;i<=1;i++)for(let j=-3;j<=1;j++){
      const x=i*dx,y=j*dy;
      if(!visible(x,y,110))continue;
      const phase=floor(t*.21+i+j)%2===0;
      signal(ctx,x+K+4,y+K+13,phase);signal(ctx,x-K-4,y-K+7,!phase);
    }
    for(let j=-3;j<=1;j++){
      const a=((1100+t*47+j*285)%1080)-540;
      const b=540-((334+t*32+j*110+1080)%1080);
      if(visible(a,j*dy+23)&&Math.hypot(a-player.x,j*dy+23-player.y)>42)paintCar(ctx,a,j*dy+23,PI/2,j%2?3:2);
      if(visible(b,j*dy-24)&&hypot(b-player.x,j*dy-24-player.y)>(j?42:72)){
        if(!j)bus(ctx,b,-25);else paintCar(ctx,b,j*dy-24,-PI/2,j%2?2:1);
      }
    }
    for(let i=-1;i<=1;i++){
      const y=(t*36+1080+i*410)%1340-940;
      if(visible(i*dx-23,y)&&Math.hypot(i*dx-23-player.x,y-player.y)>40)paintCar(ctx,i*dx-23,y,PI,i?4:1);
    }
    if(driving)for(const b of blocks){
      if(b.id==null||!visible(b.x,b.y)||hypot(b.x-player.x,b.y-player.y)<38)continue;
      flag(ctx,b.x,b.y-22+sin(t*3+b.id)*2,b.id===4?'G':b.id+1,visited.has(b.id)?'#6bf5ca':'#f9f6e8');
    }
    paintCar(ctx,player.x,player.y,player.angle,0,player.fast);
    flag(ctx,player.x,player.y-34+sin(t*3)*2,'P1');
  }
  window.PixelCity={paint,blocks,atlas,tile,dx,dy,K};
})();

// Coordinates are on the 384px-high panorama. The axle, trestle, and
// spillway stay in place as the paddles pass behind the falling water.
const turn = Math.PI * 2;

function stroke(c,x,y,u,v,color,width=1){
  c.strokeStyle=color;
  c.lineWidth=width;
  c.beginPath();
  c.moveTo(x,y);
  c.lineTo(u,v);
  c.stroke();
}

function oval(c,x,y,w,h,color){
  c.fillStyle=color;
  c.beginPath();
  c.ellipse(x,y,w,h,0,0,turn);
  c.fill();
}

// Parabolic streaks break into foam at the foot of a fall.
export function cascade(c,t,x,y,width,height,drift){
  c.save();
  c.beginPath();
  c.rect(x-2,y,width+drift+5,height+4);
  c.clip();
  for(let i=0;i<width*2;i++){
    const lane=(i*.618)%1;
    const p=(t*(.72+lane*.32)+i*.37)%1;
    const u=x+lane*width+drift*(1-(1-p)**3);
    const v=y+height*p*p;
    c.fillStyle=i%3?'#ebffff9e':'#70b6e1a8';
    c.fillRect(Math.round(u),Math.round(v),1,1+Math.floor(p*height*.075));
    const jump=(t*2+i*.41)%1;
    c.fillStyle='#edffffa0';
    c.fillRect(Math.round(x+lane*width+drift+4*jump),Math.round(y+height-20*jump*(1-jump)),2,1);
  }
  c.restore();
}

function waterwheel(c,t,large){
  c.save();
  // Clip around masonry, the wooden aqueduct, and the stationary bearing.
  const outline = large
    ? 'M181 199H207V152H282L329 222V315H252V293H243V272H236V252H181Z'
    : 'M740 165H822V198H783V215H740Z';
  c.clip(new Path2D(outline));
  c.translate(large?227:794,large?242:195);
  if(!large)c.scale(-.49,.35);
  const angle=t*turn/(large?34:27);
  const count=large?12:8;
  const rx=55,ry=86;
  oval(c,0,0,rx,ry,'#191524');
  // The far rim is recessed. The near spokes pick up the light on one edge.
  for(let i=0;i<count;i++){
    const a=angle+i*turn/count, x=Math.cos(a)*rx, y=Math.sin(a)*ry;
    stroke(c,11,0,11+x*.76,y*.86,'#40232a',4);
  }
  for(let i=0;i<count;i++){
    const a=angle+i*turn/count, x=Math.cos(a)*rx, y=Math.sin(a)*ry;
    stroke(c,0,0,x,y,'#301b1c',7);
    stroke(c,0,0,x,y,'#7c4026',5);
    stroke(c,1,-2,x+1,y-2,'#c0793f',1.4);
    oval(c,x*.89,y*.89,1.3,1.7,'#211625');
  }
  c.beginPath();
  c.ellipse(0,0,rx,ry,0,0,turn);
  c.lineWidth=6;c.strokeStyle='#713520';c.stroke();
  c.lineWidth=1.5;c.strokeStyle='#e7984a';c.stroke();
  // Only the near half of the buckets is visible edge-on. Water spills
  // over the outside edge before reaching the lower arc.
  for(let i=0;i<count*2;i++){
    const a=angle+i*Math.PI/count;
    const light=Math.cos(a);
    if(light<=0)continue;
    const x=rx*light,y=ry*Math.sin(a);
    const w=(large?32:40)*light;
    stroke(c,x,y+2,x+w,y+4,'#341827',4*light);
    stroke(c,x,y,x+w,y+2,'#d48549',2.4*light);
    stroke(c,x,y-1,x+w,y+1,'#ffca78',light);
  }
  oval(c,0,0,12,13,'#54241a');
  oval(c,0,0,10,11,'#da8742');
  oval(c,-2,1,9,10,'#6d351e');
  oval(c,-6,1,7,9,'#2f1821');
  oval(c,-7,0,4,5,'#a25d33');
  c.restore();
  if(large){
    cascade(c,t,270,161,17,66,25);
    cascade(c,t,294,219,24,98,9);
    cascade(c,t,342,331,64,25,12);
  }else cascade(c,t,742,181,13,34,3);
}

// Save a clean section of roof, sky and masonry behind the rotor once.
// Samples come from adjacent parts of this same panorama at native scale.
const backing=new WeakMap();
function windmillBacking(img){
  if(backing.has(img))return backing.get(img);
  const layer=document.createElement('canvas');
  layer.width=304;layer.height=245;
  const g=layer.getContext('2d');
  g.translate(-775,0);
  g.drawImage(img,0,0);
  g.imageSmoothingEnabled=false;
  function patch(mask,sx,sy,sw,sh,x,y,w=sw,h=sh){
    g.save();
    g.clip(new Path2D(mask));
    g.drawImage(img,sx,sy,sw,sh,x,y,w,h);
    g.restore();
  }
  // Continue the sky across the whole sweep. Feather just the two vertical
  // joins, keeping the palms at the right and the distant ridge intact.
  g.save();
  g.clip(new Path2D('M775 0H1079V94L1052 115L1027 116L1000 149L971 154L940 104L899 105L875 155L775 160Z'));
  for(let x=775;x<1079;x++){
    g.globalAlpha=Math.min(1,(x-775)/17,(1079-x)/29);
    g.drawImage(img,460+x-775,0,1,140,x,0,1,160);
  }
  g.restore();
  patch('M775 155L796 156L804 153L814 154L828 150L838 149L850 144L872 151L864 195L834 204L798 209Z',
    687,151,85,51,775,144,97,66);
  patch('M798 206L850 201L817 227L799 229Z',748,205,56,24,797,202);
  patch('M983 176L1012 206L981 222Z',745,163,36,37,978,174,36,50);
  patch('M917 147L979 151L989 227L927 245Z',927,241,53,49,917,147,72,98);
  // Timber roof and the fixed bearing under the hub.
  for(let i=-10;i<=10;i++){
    stroke(g,914,89,922+i*6,160,i<0?'#533039':'#1c2036',7);
    stroke(g,914,89,922+i*6,160,i<0?'#cb8051':'#514152',1.4);
  }
  stroke(g,860,160,985,160,'#251927',5);
  stroke(g,915,102,898,111,'#311e2a',14);
  backing.set(img,layer);
  return layer;
}

function windmill(c,img,t){
  c.drawImage(windmillBacking(img),775,0);
  c.save();
  c.translate(898,110);
  // A foreshortened rotor, with the canvas stretched along each spar.
  c.transform(1,-.08,.08,.87,0,0);
  c.rotate(-.62+t*turn/58+.035*Math.sin(t*.62));
  for(let i=0;i<4;i++){
    c.save();
    c.beginPath();c.moveTo(19,9);c.lineTo(138,5);c.lineTo(119,98);
    c.closePath();c.clip();
    // Use the sunlit cloth from the original upper sail, including its seams.
    c.transform(.848,.818,-.669,.859,19,9);
    c.drawImage(img,920,18,130,94,-8,-89,130,94);
    c.restore();
    stroke(c,0,0,145,0,'#251927',5);
    stroke(c,3,-1,145,-1,'#d28848',1.6);
    stroke(c,19,9,138,5,'#5c3024',2);
    stroke(c,19,9,119,98,'#743622',2);
    stroke(c,119,98,138,5,'#69392c',2);
    for(let j=0;j<=6;j++){
      const u=j/6;
      stroke(c,19+119*u,0,19+100*u,9+89*u,'#804323ac',1.5);
    }
    c.rotate(Math.PI/2);
  }
  c.restore();
  oval(c,898,110,12,11,'#311b20');
  oval(c,896,109,8,8,'#e49a45');
  oval(c,894,110,6,7,'#58271d');
  oval(c,893,109,3,3,'#b66c33');
}

export function drawMill(c,img,key,t){
  if(key==='bg_azucar'||key==='mill')waterwheel(c,t,key==='bg_azucar');
  if(key==='bg_canaveral')windmill(c,img,t);
}

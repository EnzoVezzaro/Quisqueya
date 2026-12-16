// Chapter I gestures besides planting (siembra.js), each with a real object:
//  - batey: the rubber ball is struck "more often with the hip", never the
//    hands (Oviedo, Historia general, VI.2); it flies off in an arc.
//  - river: a cotton fishing net (chinchorro) closes on the fish; the catch
//    hangs from a float (Ríos-Hernández 2018; Taíno Museum, Daily Life).
//  - cave: a charcoal pictograph; the Borbón/Pomier paintings are black
//    charcoal figures of birds and people (López Belando, C-14, 2021).
//  - coast: the guamo or fotuto, a lambí (Lobatus gigas) shell with its
//    apex cut off, blown to call and warn (Centro León; L. Guitar 2006).
// Drawn with fillRect only, so tools/gestos.mjs previews the same code.

const px=(c,x,y,col)=>{c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),1,1);};
const ease=u=>u*u*(3-2*u);
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));

// Seconds each gesture shows after the objective is met.
export const STRIKE=.22,BLOW=.8;

// ---- batey ---------------------------------------------------------------
// The contact point on Yaí's tucked frame (fall, frame 10): her hip, behind
// and 10 px above the feet.
export const HIP=[-2,-10];
// Las Casas: low balls were returned "con la punta de la nalga", so the
// ball leaves behind her, up and back, then falls.
export function ballArc(s,face){
  return {dx:-face*130*s,dy:-230*s+330*s*s};
}
// A short white-gold burst at the hip for the first frames of the strike.
export function hipFlash(c,x,y,k){
  if(k>=1)return;
  const r=Math.round(2+5*ease(k)),col=k<.35?'#fff6d6':'#ffd76a';
  for(const [i,j] of [[1,0],[-1,0],[0,1],[0,-1],[.7,.7],[-.7,.7],[.7,-.7],[-.7,-.7]]){
    const long=i&&j?.6:1;
    for(let d=Math.max(1,r-2);d<=r*long;d++)px(c,x+i*d,y+j*d,col);
  }
  if(k<.35)px(c,x,y,'#ffffff');
}

// ---- river ---------------------------------------------------------------
// Cotton cord: off white, a shade darker where it crosses itself.
const CORD=['#efe6cf','#bfb08c','#7d6f57'];
// A diamond mesh of cord, 4 px between knots, inside the test inside(i,j).
function mesh(c,x0,y0,w,h,inside){
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    if(!inside(i,j))continue;
    const a=(i+j)%3===0,b=(i-j+300)%3===0;
    if(a||b)px(c,x0+i,y0+j,a&&b?CORD[2]:a?CORD[0]:CORD[1]);
  }
}
// The cast: the net opens from her hand toward the fish as k goes 0 → 1.
export function netFan(c,hx,hy,fx,fy,k){
  const t=ease(clamp(k));
  const ex=hx+(fx-hx)*t,ey=hy+(fy-hy)*t,len=Math.hypot(ex-hx,ey-hy);
  if(len<2)return;
  const ux=(ex-hx)/len,uy=(ey-hy)/len;
  const box=Math.ceil(len)+8;
  // A fan 1 px wide at the hand and up to 12 px wide at the leading edge.
  mesh(c,Math.round(hx-box),Math.round(hy-box),box*2,box*2,(i,j)=>{
    const dx=i-box,dy=j-box,along=dx*ux+dy*uy,across=Math.abs(-dx*uy+dy*ux);
    return along>=0&&along<=len&&across<=.5+6*along/Math.max(len,12);
  });
  // The weighted lead line of the net, darker.
  for(let s=-6;s<=6;s++)px(c,ex-uy*s,ey+ux*s,CORD[2]);
}
// The closed net bag: 21 × 13 px, its mouth gathered at the top centre.
// Call it after drawing the fish so the cord crosses over it.
export function netBag(c,x,y){
  const X=Math.round(x)-10,Y=Math.round(y)-7;
  const inside=(i,j)=>{const u=(i-10)/10.5,v=(j-6.5)/6.5;return u*u+v*v<=1&&!(j<3&&Math.abs(i-10)>2+j*3);};
  mesh(c,X,Y,21,14,inside);
  // The cord rim of the bag, so its outline reads at 1x.
  for(let j=0;j<14;j++)for(let i=0;i<21;i++)
    if(inside(i,j)&&(!inside(i-1,j)||!inside(i+1,j)||!inside(i,j+1)))px(c,X+i,Y+j,CORD[1]);
  for(let i=-1;i<=1;i++)px(c,x+i,Y,CORD[2]);
}
// A higüero gourd float, 9 × 6 px, lit from the top left.
export function float(c,x,y){
  for(let j=-3;j<=2;j++)for(let i=-4;i<=4;i++){
    const r=i*i/20+j*j/7;if(r>1)continue;
    px(c,x+i,y+j,r>.7?'#5b4320':i+j<-2?'#e0c46a':'#a98a3c');
  }
}
// The line from the float down to the bag, swaying a pixel.
export function netLine(c,x,top,y,sway){
  for(let j=Math.round(top);j<Math.round(y)-5;j++)px(c,x+Math.round(sway*Math.sin((j-top)/6)),j,CORD[1]);
}

// ---- cave ----------------------------------------------------------------
// A charcoal figure with raised arms and bent legs, as in the cave panels:
// a round head with two eyes, then body, arms and legs, in drawing order.
const FIGURE=(()=>{
  const p=[];
  const ring=[[4,0],[5,0],[6,0],[7,1],[8,2],[8,3],[7,4],[6,5],[5,5],[4,5],[3,4],[2,3],[2,2],[3,1]];
  p.push(...ring,[4,2],[6,2]);
  for(let j=6;j<=11;j++)p.push([5,j]);
  for(const s of [-1,1]){
    for(let i=1;i<=4;i++)p.push([5+s*i,8]);
    for(let j=7;j>=5;j--)p.push([5+s*4,j]);
    p.push([5+s*3,4],[5+s*5,4]);
  }
  for(const s of [-1,1]){
    p.push([5+s,12],[5+s*2,13],[5+s*3,14],[5+s*3,15],[5+s*3,16],[5+s*4,16]);
  }
  return p;
})();
export const FIGURE_W=11,FIGURE_H=17;
// Draw the first k of the figure, top left at x,y; a dull charcoal black
// with a slightly greyer stroke where the stick dragged.
// The pale limestone face the figure is painted on, so the charcoal reads
// on a dark cave wall: an irregular patch a little larger than the figure.
function panel(c,x,y){
  for(let j=-2;j<FIGURE_H+2;j++)for(let i=-3;i<FIGURE_W+3;i++){
    const u=(i-5)/9,v=(j-8)/11,r=u*u+v*v+.08*Math.sin(i*1.7+j*.9);
    if(r>1)continue;
    px(c,x+i,y+j,r>.72?'#8f8574':(i+j)%7===0?'#b9ad94':'#c9bea4');
  }
}
export function pictograph(c,x,y,k=1){
  panel(c,x,y);
  const n=Math.round(FIGURE.length*clamp(k));
  for(let i=0;i<n;i++){
    const [a,b]=FIGURE[i];
    px(c,x+a,y+b,(a*7+b*3)%5===0?'#3a302dcc':'#1b1514e6');
  }
  return n<FIGURE.length&&n>0?FIGURE[n-1]:null;
}
// Charcoal dust falling from the stick while she draws.
export function dust(c,x,y,t){
  for(let i=0;i<3;i++){
    const f=(t*2.3+i*.37)%1;
    px(c,x+((i*5)%3)-1,y+1+Math.round(f*10),'#2a2220'+(f<.6?'cc':'66'));
  }
}

// ---- coast ---------------------------------------------------------------
// Queen conch (Lobatus gigas): cream outside, pink flared lip. The apex is
// cut off as the mouthpiece.
const SHELL=['#5b3a2e','#a47a56','#dcc093','#f4e6c2'],LIP=['#c2566a','#f19aa0'];
// The guamo held from the lips (mx,my) toward the raised hand (hx,hy).
export function conch(c,mx,my,hx,hy){
  const len=Math.hypot(hx-mx,hy-my)+3,ux=(hx-mx)/(len-3),uy=(hy-my)/(len-3);
  for(let s=0;s<=len;s+=.5){
    // Narrow mouthpiece, widening spire, widest at the body whorl.
    const w=s<2?0:s<len*.55?(s-2)/(len*.55-2)*2.2:2.2+.6*Math.sin(Math.PI*(s-len*.55)/(len*.45));
    for(let d=-w;d<=w;d+=.5){
      const x=mx+ux*s-uy*d,y=my+uy*s+ux*d;
      const edge=Math.abs(d)>w-.6,lit=d*-Math.sign(ux||1)<0;
      const lip=s>len*.7&&d*(ux>=0?1:-1)>.5;
      px(c,x,y,edge?SHELL[0]:lip?LIP[(Math.floor(s)&1)]:SHELL[lit?3:(Math.floor(s+d)%3?2:1)]);
    }
  }
  px(c,mx,my,SHELL[1]);
}
// Sound rings from the bell, k in 0..1 over the blow.
export function rings(c,x,y,k,face=1,col='#fff2c8'){
  const aim=face>0?-1.2:-Math.PI+1.2;
  for(let n=0;n<3;n++){
    const f=k*1.6-n*.3;
    if(f<=0||f>=1)continue;
    const r=4+f*22,alpha=Math.round(255*(1-f)).toString(16).padStart(2,'0');
    for(let a=-1.1;a<=1.1;a+=1/r)px(c,x+Math.cos(a+aim)*r,y+Math.sin(a+aim)*r,col+alpha);
  }
}
// Where the conch sits on the climbing frame (8) she raises it with: from
// her lips to her raised hand, relative to her anchor and feet, facing right.
export const BLOW_MOUTH=[4,-38],BLOW_HAND=[12,-45];
export const REACH_HAND=[12,-45];

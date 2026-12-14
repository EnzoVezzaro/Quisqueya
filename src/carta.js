import {sightLight} from './luz.js';
// The courier is fictional. A contact gives or accepts a sealed message
// on the route itself. The player's task is choosing how to cross the street.
export const courier=z=>z>=19&&z<=25;
export const sight=138;
const observer=q=>['agent','patrol','broker'].includes(q.role);
export function inSight(q,p){
  const ahead=(p.x+9-q.x-q.offset)*(q.facing||-1);
  return observer(q)&&!q.dead&&!q.stun&&ahead>=0&&ahead<sight&&Math.abs(q.y-p.y-40)<48;
}
export function letterStep(g,k,dt){
  const a=g.link,p=g.p;
  a.tucked=p.onGround&&k.has('down')&&!p.dash;
  // React on the first visible frame. Exposure only controls the delivery bonus.
  a.watched=false;
  if(!a.tucked&&!p.dash)for(const q of g.threats){
    if(!inSight(q,p))continue;
    a.watched=true;
    if(!q.elite&&q.pattern!==3)q.alert=1.25;
    // Start the first ranged wind-up without skipping later cooldowns.
    if(q.pattern===3&&!q.toss&&!q.landed)q.wind=Math.min(q.wind??.7,.7);
    if(q.elite&&!q.fired)q.pulse=Math.min(q.pulse??.6,.6);
  }
  if(a.clean){
    a.exposure=Math.max(0,a.exposure+dt*(a.watched?1:a.tucked?-2:-.8));
    if(a.exposure>=.76)a.clean=false;
  }
}

function envelope(c,x,y,ink,broken=false){
  c.fillStyle='#201429';c.fillRect(x-10,y-7,20,14);
  c.fillStyle=ink;c.fillRect(x-9,y-6,18,12);
  c.fillStyle='#aa6139';
  for(let i=0;i<8;i++)for(const side of [-1,1])c.fillRect(x+side*(8-i),y-5+(i>>1),2,1);
  c.fillStyle=broken?'#331524':'#c42d31';c.fillRect(x-2,y-2,5,5);
  if(broken)for(let i=-6;i<7;i++)c.fillRect(x-i,y+i,3,1);
}
export function contact(c,x,y,pickup,t){
  const reach=Math.round(4*Math.sin(t*3));
  if(pickup)envelope(c,x+19+reach,y-27,'#ffda7b');
  else{
    // A waiting pair of hands, with the matching seal above them.
    envelope(c,x-22,y-41+reach,'#82fce3');
    c.fillStyle='#ffc18b';c.fillRect(x-29,y-26,15,4);
    c.fillStyle='#914436';c.fillRect(x-23,y-22,11,3);
  }
}
export function lookout(c,g,q,x,y,t=0){
  if(!observer(q)||q.dead||q.stun)return false;
  const seen=q.alert>0||inSight(q,g.p)&&!g.link.tucked&&!g.p.dash;
  c.save();c.translate(Math.round(x+q.offset),y-33);c.scale(q.facing||-1,1);
  sightLight(c,sight,seen,t);
  if(seen){
    // Leave room for a raised bundle, a rush cue or the elite's health.
    c.translate(q.aiming||q.elite||q.bracing?22:0,-36);
    c.fillStyle='#24112c';
    c.fillRect(-4,1,9,7);c.fillRect(-3,0,7,11);c.fillRect(-3,12,7,6);
    c.fillStyle='#ff492f';
    c.fillRect(-2,1,5,8);c.fillRect(-1,8,3,2);c.fillRect(-2,13,5,4);
    c.fillStyle='#fff3a0';
    c.fillRect(-2,1,5,2);c.fillRect(-1,3,2,5);c.fillRect(-1,13,3,2);
    for(const side of [-1,1])for(let j=0;j<3;j++)
      c.fillRect(side*(7+j)-1,6-j,2,2);
  }
  c.restore();
  return true;
}
// Interpolate between the contact's hand and the moving courier. Never
// stop the player or wait for the visual to finish before accepting input.
export function handoff(c,g,x,y,cam,reduced){
  const e=g.exchange;
  if(reduced||!e||g.clock-e.start>=.42)return false;
  const t=(g.clock-e.start)/.42,u=e.pickup?t:1-t;
  const hand=e.q.x-cam+(e.pickup?17:-17),height=e.q.y-28;
  const drop=g.link?.tucked?13:20;
  envelope(c,Math.round(hand+(x+g.p.face*10-hand)*u),Math.round(height+(y-drop-height)*u-18*Math.sin(t*Math.PI)),
    e.pickup?'#ffda7b':'#82fce3',!e.clean);
  return true;
}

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
  a.watched=!a.tucked&&!p.dash&&g.threats.some(q=>inSight(q,p));
  if(!a.clean)return;
  a.exposure=Math.max(0,a.exposure+dt*(a.watched?1:a.tucked?-2:-.8));
  if(a.exposure>=.76)a.clean=false;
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
export function lookout(c,g,q,x,y){
  if(!observer(q)||q.dead||q.stun||!g.link.clean)return false;
  const seen=inSight(q,g.p)&&!g.link.tucked&&!g.p.dash;
  const ink=seen?'#ff7850':'#ffde89';
  c.save();c.translate(Math.round(x+q.offset),y-33);c.scale(q.facing||-1,1);
  c.fillStyle=ink;c.globalAlpha=seen?.32:.17;
  c.beginPath();c.moveTo(6,0);c.lineTo(sight,-31);c.lineTo(sight,33);c.closePath();c.fill();
  c.globalAlpha=1;
  for(let i=22;i<sight;i+=8){
    c.fillRect(i,Math.round(i*33/sight),4,1);
    c.fillRect(i,-Math.round(i*31/sight),4,1);
  }
  // Eye opens above the watcher. The pupil follows its facing.
  c.fillStyle='#201429';c.fillRect(-10,-35,21,11);
  c.fillStyle=ink;c.fillRect(-8,-31,17,3);c.fillRect(-6,-33,13,7);
  c.fillStyle='#201429';c.fillRect(2,-32,4,5);
  if(seen){c.fillStyle=ink;c.fillRect(-1,-47,3,7);c.fillRect(-1,-39,3,2);}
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
  const drop=g.link?.tucked?13:60;
  envelope(c,Math.round(hand+(x-hand)*u),Math.round(height+(y-drop-height)*u-18*Math.sin(t*Math.PI)),
    e.pickup?'#ffda7b':'#82fce3',!e.clean);
  return true;
}
export function carried(c,g,x,y,t){
  const a=g.link;
  if(a.tucked||g.p.dash){
    c.fillStyle='#82fce3';c.fillRect(x-10,y-3,20,2);
    envelope(c,x-g.p.face*8,y-13,'#82fce3',!a.clean);
    return;
  }
  const top=y-60;
  envelope(c,x,top+Math.round(2*Math.sin(t*4)),!a.clean?'#ac8d83':a.watched?'#ff9162':'#ffdf87',!a.clean);
  if(a.clean&&(a.watched||a.exposure>0)){
    c.fillStyle='#170e22';c.fillRect(x-14,top-16,28,5);
    c.fillStyle='#ff6941';c.fillRect(x-13,top-15,Math.min(26,Math.ceil(26*a.exposure/.76)),3);
    if(a.watched&&g.p.onGround){
      const u=x-21*g.p.face;
      c.fillStyle='#061726';c.fillRect(u-8,top-6,16,16);
      c.fillStyle='#82fce3';c.fillRect(u-1,top-4,3,9);
      for(let j=0;j<6;j++)c.fillRect(u-j,top+6-j,1+2*j,1);
    }
  }
}

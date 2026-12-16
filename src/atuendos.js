// Outfits are painted onto the hero's own pixels, the way 16-bit games
// re-dressed a sprite: the body keeps its silhouette, outline and shading,
// and each garment swaps the colours where it is worn and adds a few
// hand-placed details. Works on every era's hero and on every frame.
//
// The layer is 128 × 112 with the hero's waist at x 64 and soles at y 80.
// Rows are measured from the crown (the first row of the head).

const hex=s=>[parseInt(s.slice(1,3),16),parseInt(s.slice(3,5),16),parseInt(s.slice(5,7),16)];
const ramp=(...c)=>c.map(hex);
const W=128,H=112,MID=64;

// Skin in these sprites is a warm, saturated orange-brown; dyed red cloth
// has green and blue close together, cream and gold have red close to green.
export function isSkin(r,g,b){
  return r>=110&&g>=60&&b<=125&&r-g>=40&&r-g<=125&&g-b>=30;
}
const lum=(r,g,b)=>.3*r+.59*g+.11*b;

function reader(d,face){
  const at=(x,y)=>(y*W+x)*4;
  const alpha=(x,y)=>x>=0&&y>=0&&x<W&&y<H&&d[at(x,y)+3]>40;
  let top=-1;
  for(let y=0;y<H&&top<0;y++)for(let x=MID-10;x<=MID+10;x++)if(alpha(x,y)){top=y;break;}
  // The run of body pixels through the waist line: the torso, without a
  // swinging arm or a flying braid that is not attached on this row.
  const spans=new Map();
  const span=y=>{
    if(spans.has(y))return spans.get(y);
    let c=-1;
    for(const k of [0,1,-1,2,-2,3,-3])if(alpha(MID+k,y)){c=MID+k;break;}
    let s=null;
    if(c>=0){let l=c,r=c;while(alpha(l-1,y))l--;while(alpha(r+1,y))r++;s=[l,r];}
    spans.set(y,s);return s;
  };
  const rgb=(x,y)=>{const i=at(x,y);return [d[i],d[i+1],d[i+2]];};
  const skin=(x,y)=>alpha(x,y)&&isSkin(...rgb(x,y));
  // Hair is a dark violet; the outline is darker and saturated blue cloth bluer.
  const hair=(x,y)=>{if(!alpha(x,y))return false;const [r,g,bl]=rgb(x,y),l=lum(r,g,bl);return bl>=r&&bl-r<40&&l>=28&&l<100;};
  const light=(x,y)=>lum(...rgb(x,y));
  const set=(x,y,c,a=255)=>{if(x<0||y<0||x>=W||y>=H)return;const i=at(x,y);d[i]=c[0];d[i+1]=c[1];d[i+2]=c[2];d[i+3]=a;};
  // Shade a pixel from a ramp [outline, dark, mid, light] by the body's own
  // light, so folds, the arm edge and the outline stay readable.
  const shade=(x,y,r)=>{
    const l=light(x,y),k=l<46?0:l<110?1:l<205?2:3;
    set(x,y,r[k]);
  };
  // Front is the facing side: +1 means the chest is towards larger x.
  const fx=dx=>MID+dx*face;
  return {top,span,alpha,skin,hair,light,set,shade,rgb,face,fx};
}

// Torso rows between two crown offsets; columns limited to the torso run,
// optionally only within `half` pixels of the waist line.
function torso(b,from,to,half,fn){
  for(let y=b.top+from;y<=b.top+to;y++){
    const s=b.span(y);if(!s)continue;
    const l=Math.max(s[0],half?MID-half:0),r=Math.min(s[1],half?MID+half:W);
    for(let x=l;x<=r;x++)if(!b.hair(x,y)||y<b.top+11)fn(x,y,x===s[0]||x===s[1]);
  }
}
// One pixel of padding around a garment edge, for quilted and leather bulk.
function bulk(b,from,to,half,color){
  for(let y=b.top+from;y<=b.top+to;y++){
    const s=b.span(y);if(!s)continue;
    for(const x of [s[0]-1,s[1]+1])if(Math.abs(x-MID)<=half+1&&!b.alpha(x,y))b.set(x,y,color);
  }
}
// The chest edge on a row, never further than a hand swung across it.
// Clean shading for a garment that covers the old clothes: outline on the
// silhouette, light on the chest side, shadow on the back and the hem.
// Bare arms at the sides stay skin.
function cloth(b,from,to,half,r,detail){
  for(let y=b.top+from;y<=b.top+to;y++){
    const s=b.span(y);if(!s)continue;
    // Narrower at the shoulders; a long coat flares below the waist.
    const dy0=y-b.top,w=dy0<from+2?half-1:dy0>24&&to>29?half+1:half;
    const l=Math.max(s[0],MID-w),rr=Math.min(s[1],MID+w);
    for(let x=l;x<=rr;x++){
      if(b.hair(x,y)&&y>b.top+11)continue;
      if(b.skin(x,y)&&Math.abs(x-MID)>=4)continue;
      const rim=!b.alpha(x-1,y)||!b.alpha(x+1,y)||!b.alpha(x,y-1)||!b.alpha(x,y+1);
      const f=(x-MID)*b.face,dy=y-b.top;
      let k=rim?0:f<=-3?1:f>=1&&f<=3?3:2;
      if(!rim&&(dy===to||(x===l||x===rr)))k=Math.min(k,1);
      b.set(x,y,r[k]);
      if(detail&&!rim)detail(x,y,f,dy,k);
    }
  }
}
const front=(b,y)=>{const s=b.span(y);return s?(b.face>0?Math.min(s[1],MID+5):Math.max(s[0],MID-5)):MID;};

// --- The garments --------------------------------------------------------
const cotton=ramp('#3d2f22','#a8916a','#d9c69c','#f4ead0');
const steel=ramp('#272c35','#6b7682','#aab5c0','#e9eef2');
const leather=ramp('#2c170c','#6b3b1c','#9a5f2e','#c98a4e');
const plate=ramp('#14181f','#2e3a4a','#45566b','#6c7f94');
const indigo=ramp('#141a33','#25386b','#3b5596','#6f8ac4');
const strip=ramp('#3a3226','#bfb29a','#e4dbc4','#fbf6e8');
const gold=ramp('#4a2c0c','#a8701f','#e0a83a','#fde58a');
const bija=ramp('#3a0f0a','#8e2616','#c93b22','#f06a3e');
const red=hex('#b8432a'),jagua=hex('#1c1a26'),bead=hex('#f6efe0'),shell=hex('#e7d3b8'),cord=hex('#3b2a1a');

const wardrobe=[
  // 0 Escaupil: thick quilted cotton with diamond stitching, past the hips.
  b=>{
    cloth(b,12,29,5,cotton,(x,y,f,dy,k)=>{if((x+y)%4===0||(x-y+200)%4===0)b.set(x,y,cotton[Math.max(1,k-1)]);});
    bulk(b,14,28,5,cotton[0]);
  },
  // 1 Cuirass and morion: polished breastplate with a central ridge, lames
  // over the hips. The helmet comes from the sprite sheet.
  b=>{
    cloth(b,12,23,4,steel,(x,y,f,dy)=>{
      if(f===1&&dy>13&&dy<22)b.set(x,y,steel[3]);
      if(f===2&&dy===14)b.set(x,y,steel[3]);
      if(dy===12)b.set(x,y,steel[1]);
    });
    cloth(b,24,28,4,steel,(x,y,f,dy)=>b.set(x,y,dy%2?steel[1]:steel[2]));
  },
  // 2 Leather coat: sleeveless, of layered hide, down to the thighs, open
  // at the front with a stitched edge and a darker hem.
  b=>{
    cloth(b,12,32,4,leather,(x,y,f,dy)=>{
      if(f===2&&dy>13)b.set(x,y,leather[0]);
      else if(f===3&&dy>13&&dy%2)b.set(x,y,leather[3]);
      else if(dy>=30)b.set(x,y,leather[1]);
      else if(dy===12||dy===13)b.set(x,y,leather[3]);
    });
    bulk(b,25,32,5,leather[0]);
  },
  // 3 Steel helmet only.
  ()=>{},
  // 4 Plate carrier: dark panels, a row of pouches, shoulder straps.
  b=>{
    cloth(b,12,25,4,plate,(x,y,f,dy)=>{
      if(dy>=20&&dy<=23&&(f+9)%3!==2)b.set(x,y,dy===20?plate[3]:plate[2]);
      if(dy<=13&&Math.abs(f)>=2)b.set(x,y,plate[0]);
    });
  },
  // 5 Bija and jagua: red annatto over the skin, black genipap stripes on
  // the face, arms and legs.
  b=>{
    for(let y=b.top;y<b.top+48;y++)for(let x=MID-24;x<=MID+24;x++){
      if(!b.skin(x,y))continue;
      const dy=y-b.top;
      b.shade(x,y,bija);
      // Two bars across the cheek, bands on the limbs.
      if(dy>=5&&dy<=8&&dy%2&&(x-MID)*b.face>-2)b.set(x,y,jagua);
      else if(dy>12&&(Math.abs(x-MID)>3||dy>30)&&(dy+(x>MID?1:0))%5===0)b.set(x,y,jagua);
    }
  },
  // 6 Guanín: a hammered disk of gold, copper and silver alloy on a cord.
  b=>{
    const y0=b.top+14,cx=front(b,y0+2)-b.face*3;
    for(let k=0;k<4;k++){b.set(cx-2+k%2-b.face,y0-2-k,cord);b.set(cx+2-k%2,y0-2-k,cord);}
    const disk=['.oOo.','oOWOo','OWOOO','oOOOo','.oOo.'];
    disk.forEach((row,j)=>[...row].forEach((ch,i)=>{
      if(ch==='.')return;
      b.set(cx-2+i,y0+j,ch==='W'?gold[3]:ch==='O'?gold[2]:gold[1]);
    }));
    b.set(cx-3,y0+2,gold[0]);b.set(cx+3,y0+2,gold[0]);b.set(cx,y0-1,gold[0]);b.set(cx,y0+5,gold[0]);
  },
  // 7 Cotton belt with shell beads and a cemí face at the front.
  b=>{
    torso(b,21,23,5,(x,y)=>{
      const dy=y-b.top;
      b.set(x,y,dy===22?((x>>1)%2?bead:red):dy===21?cotton[3]:cotton[1]);
    });
    const y=b.top+21,x=front(b,y)-b.face*2;
    const face=['#Xo#','oXXo','.oo.'];
    face.forEach((row,j)=>[...row].forEach((ch,i)=>{
      const px=x+(i-1)*b.face;
      if(ch==='#'||ch==='X')b.set(px,y+j,ch==='#'?jagua:shell);
      else if(ch==='o')b.set(px,y+j,cotton[1]);
    }));
    for(const i of [-1,1]){b.set(x+i*b.face,b.top+24,cotton[2]);b.set(x+i*b.face,b.top+25,cotton[1]);}
  },
  // 8 Feather crest and cotton leg bands.
  b=>{
    const back=-b.face,hx=MID+back*1;
    const plumes=[['#c8302a','#ff6a3d',9,-.25],['#f0c040','#fff08a',10,0],['#2f8f4a','#7fd36b',9,.25],['#c8302a','#ff6a3d',7,.5],['#1f5fa8','#5fa0e8',7,-.5]].map(([d,l,n,a])=>[hex(d),hex(l),n,a]);
    for(const [dark,light,len,lean] of plumes){
      for(let k=0;k<len;k++){
        const px=Math.round(hx+back*(lean*k*.9+k*.25)),py=b.top+1-k;
        b.set(px,py,k===len-1?light:dark);
        if(k>1&&k<len-1)b.set(px+back,py,k%2?light:dark);
      }
    }
    torso(b,1,2,5,(x,y)=>{if(b.light(x,y)<120)b.set(x,y,(x>>1)%2?red:bead);});
    // Bands just below each knee, on bare calves only.
    for(let x=MID-16;x<=MID+16;x++){
      let knee=-1;
      for(let y=b.top+33;y<=b.top+42;y++)if(b.skin(x,y)){knee=y;break;}
      if(knee<0||knee>b.top+40)continue;
      b.set(x,knee+1,bead);b.set(x,knee+2,cotton[1]);
    }
  },
  // 9 War shirt: narrow-strip indigo and white cotton, covered with leather
  // and red-cloth amulet packets.
  b=>{
    for(let y=b.top+11;y<=b.top+29;y++)for(let x=MID-14;x<=MID+14;x++){
      if(!b.alpha(x,y)||b.hair(x,y))continue;
      const s=b.span(y),inside=s&&x>=s[0]&&x<=s[1];
      if(!inside&&b.skin(x,y)&&y>b.top+16)continue;
      b.shade(x,y,(x-MID+30)%3===0?indigo:strip);
    }
    bulk(b,12,29,6,indigo[0]);
    // Square packets of leather and red cloth, each with a dark lower edge.
    const packets=[[-3,13,'#8a3b22'],[1,14,'#c08a3a'],[-2,18,'#b0301f'],[2,19,'#8a3b22'],[-1,23,'#c08a3a'],[2,25,'#b0301f'],[-4,26,'#8a3b22']];
    for(const [dx,dy,color] of packets){
      const x=MID+dx*b.face,y=b.top+dy;
      if(!b.alpha(x,y)||!b.alpha(x+b.face,y+1))continue;
      const c=hex(color),lit=c.map(v=>Math.min(255,v+50));
      b.set(x,y,lit);b.set(x+b.face,y,c);b.set(x,y+1,c);b.set(x+b.face,y+1,jagua);
    }
  },
  // 10 Leather amulets: three pouches on a cord across the chest, one more
  // hanging at the hip.
  b=>{
    const pouch=(x,y)=>{
      for(const [i,j,k] of [[0,0,3],[1,0,2],[0,1,2],[1,1,1],[0,2,1],[1,2,0]])b.set(x+i*b.face,y+j,leather[k]);
    };
    const y0=b.top+13,cx=front(b,y0+3);
    for(let k=0;k<6;k++)b.set(cx-b.face*(k+1),y0+(k<3?k:5-k)+1,cord);
    pouch(cx-b.face*2,y0+3);pouch(cx-b.face*5,y0+4);
    const hip=b.top+22,hx=front(b,hip)-b.face;
    b.set(hx,hip,cord);b.set(hx,hip+1,cord);pouch(hx-b.face,hip+2);
  },
  // 11 Cowrie bandolier: a dark cord strung with white shells, from the
  // back shoulder down to the front hip.
  b=>{
    for(let k=0;k<=13;k++){
      const y=b.top+12+k,x=Math.round(MID-b.face*3+b.face*k*.55);
      if(!b.alpha(x,y))continue;
      b.set(x,y,k%2?shell:bead);b.set(x-b.face,y,cord);
    }
  }
];

export const outfits=wardrobe.length;
export function wear(k,i,face){
  const img=k.getImageData(0,0,W,H),b=reader(img.data,face);
  if(b.top<0||!wardrobe[i])return null;
  wardrobe[i](b);
  k.putImageData(img,0,0);
  return b.top;
}

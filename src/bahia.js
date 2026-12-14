// The bay is painted at the cover's native resolution. Each scanline starts
// at the far headland or beach and stops just before Yaí's hand and paddle.
// The last rows are shallow enough for the sand to show through the wash.
const coast=[
  [174,497,505],[176,464,505],[178,460,504],[180,449,503],
  [181,439,503],[183,441,502],[185,448,501],[187,459,500],
  [188,454,499],[189,435,499],[190,421,499],[191,404,498],
  [192,388,498],[193,369,497],[195,356,495],[198,353,489],
  [200,357,489],[202,358,485],[204,358,485],[206,352,484],
  [209,352,484],[212,356,483],[216,358,482],[218,371,482],
  [220,390,484],[221,400,485],[222,410,486],[223,419,486],
  [224,425,486],[225,434,486],[227,447,485],[229,460,485],
  [231,476,485],[232,485,485]
];
const tau=2*Math.PI;
export const surfFrames=180;
const sat=v=>Math.max(0,Math.min(1,v));
const smooth=v=>{const u=sat(v);return u*u*(3-2*u);};
const bell=v=>Math.exp(-v*v);
const {sin,cos,round}=Math;
const water=[];
for(let j=1;j<coast.length;j++){
  const [a,left,right]=coast[j-1],[b,l,r]=coast[j];
  for(let y=a;y<b;y++){
    const start=round(left+(l-left)*(y-a)/(b-a));
    const end=round(right+(r-right)*(y-a)/(b-a));
    for(let x=start;x<end;x++){
      const sand=220+(x-395)*.153-y;
      const offshore=smooth((y-173)/19);
      const edge=Math.min(x-start,end-1-x);
      const fade=Math.min(1,(edge+1)/6,(y-173)/5,(232-y)/4);
      // Use a fixed pixel dither to soften the boundary with the painting.
      if(fade<((x*37+y*23)%47)/47)continue;
      const d=x-440;
      const reef=smooth((x-388)/37)*smooth((y-188)/13);
      const depth=offshore*smooth((sand-1)/14);
      const blue=smooth((x-430)/68)*smooth((sand-4)/16);
      water.push({at:4*((y-174)*154+x-352),x,y,sand,reef,depth,blue,
        // Curved wave fronts refract as they pass the point.
        phase:(y-202-.15*d-.0028*d*d)*.625,
        grain:((x*13+y*71+x*y*3)%53)/53});
    }
  }
}

// Three swell trains and finer capillary ripples. A full loop takes twelve
// seconds; the moving wave groups break at different points on the shoal.
export function surf(frame){
  const rgba=new Uint8ClampedArray(154*58*4);
  const t=tau*frame/surfFrames;
  for(const p of water){
    const {at,x,y,sand,reef,depth,blue,phase,grain}=p;
    const rip=sin(x*.38+y*1.5+3*t)+.44*sin(x*.75-y*2.4-4*t);
    const ripple=sin(y*2.43+x*.087-8*t+.44*rip)+.55*sin(y*1.58-x*.15-5*t)+.24*rip;
    const chop=sin(.29*x+.54*y+4*t)+.5*sin(.55*x-1.7*y+6*t);
    const wave=phase-4*t+.35*sin(.083*x+2*t)+.27*sin(phase*.5+t)+.20*chop;
    const group=.5+.5*cos(.092*x+.24*y+3*t+.4*chop);
    const crest=cos(wave);
    const slope=sin(wave)+.42*sin(2*wave)+.65*ripple;
    const texture=round((slope*10+chop*3+grain*6)/3)*3;
    const shallows=smooth((y-174)/14);
    let r=44-37*shallows+texture*.48;
    let g=88+78*shallows-34*depth-33*blue+texture;
    let b=137+13*blue+texture*.8;
    const wash=sand+1.55*cos(phase+sand*.625-4*t-1.1)+.55*chop+.28*ripple;
    const mint=smooth((13-wash)/12)*shallows;
    r+=45*mint;g+=20*mint;b+=12*mint;

    // A dark face gathers behind each crest before it collapses. The
    // remnants spread down the beach and dissolve in the returning water.
    const breakZone=reef*smooth((30-sand)/18);
    const lift=breakZone*(.55+.45*group);
    const shadow=lift*smooth((-sin(wave)-.16)/.8);
    g-=47*shadow;b-=23*shadow;
    const peak=crest+.10*chop+.11*ripple+.21*grain;
    const lip=smooth((peak-1.37+lift*.64)/.24);
    const lace=smooth((sin(wave)-.18)/.7)*smooth((chop+ripple+grain-1.1)/1.4);
    const swash=bell((wash-3.4)/1.45)*(.70+.16*chop+.23*grain);
    const breaker=bell((wave-Math.round(wave/tau)*tau-.9)/.8)*smooth((chop+rip+grain)/2);
    const foam=sat((lip+.48*lace+.56*breaker)*lift+swash);
    const white=foam>.81?1:foam>.55?.77:foam>.23?.45:foam;
    r+=(234-r)*white;g+=(250-g)*white;b+=(232-b)*white;

    // Reflection width and broken highlights follow the same surface
    // normals as the surf. Warm sand returns as the water draws back.
    const sun=bell((x-373+5*ripple+4*chop+2*rip+3*sin(2*t+y*.52))/20);
    const glint=smooth((ripple+.4*slope-.2)/1.8);
    const gold=sat(sun*(.8+glint*.4)+smooth((400-x)/58)*.39);
    const shine=sat(sun*(.56+glint)+foam*.38);
    r+=(240+32*shine-r)*gold;g+=(106+145*shine-g)*gold;b+=(79+32*shine-b)*gold;
    const beach=smooth((2.8-wash)/3);
    r+=(237-r)*beach;g+=(162-g)*beach;b+=(123-b)*beach;
    const flash=glint**5*(.32+.68*sun)*(.68+.5*grain);
    const sparkle=smooth((ripple+.35*chop+.52*grain-1.84)/.62)*depth;
    r+=100*sparkle;g+=90*sparkle;b+=70*sparkle;
    rgba[at]=r+162*flash;rgba[at+1]=g+131*flash;rgba[at+2]=b+115*flash;
    rgba[at+3]=255;
  }
  return {x:352,y:174,w:154,h:58,rgba};
}

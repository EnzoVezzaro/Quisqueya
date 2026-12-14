import {surf} from './bahia.js';
// Original pixel cels for the title. All coordinates are integer pixels in
// the 682 x 384 illustration, except for the birds' local flight anchors.
// The painters know only the palette and the pose, never the cover bitmap.
function cel(x,y,w,h,paint){
  const rgba=new Uint8ClampedArray(w*h*4);
  function dot(px,py,color){
    if(px<x||py<y||px>=x+w||py>=y+h)throw RangeError('Outside cel: '+px+','+py);
    const i=((py-y)*w+px-x)*4;
    rgba[i]=color>>16;rgba[i+1]=(color>>8)&255;rgba[i+2]=color&255;rgba[i+3]=255;
  }
  function run(px,py,n,color){
    for(let i=0;i<n;i++)dot(px+i,py,color);
  }
  function stamp(px,py,rows,palette){
    rows.forEach((row,j)=>{
      for(let i=0;i<row.length;i++)if(row[i]!=='.')dot(px+i,py+j,palette[row[i]]);
    });
  }
  paint(dot,run,stamp);
  return {x,y,w,h,rgba};
}

// A gust travels from the temple out to the tips. At the crest a thin
// strand splits away, then the heavy locks settle a few beats later.
// Each row gives the height of the ridges of three different locks.
const gust=[
  [48,60,66, 83,88,101, 114,127,144],
  [47,59,68, 83,90,102, 115,128,146],
  [46,58,69, 82,91,104, 116,130,148],
  [45,56,68, 80,91,106, 116,132,150],
  [44,54,66, 78,89,106, 115,133,152],
  [43,51,62, 76,86,105, 113,133,153],
  [43,49,57, 75,83,102, 111,131,152],
  [44,48,52, 75,80,98, 109,128,149],
  [46,49,49, 76,77,93, 108,124,145],
  [48,51,48, 78,76,88, 108,119,140],
  [49,54,49, 81,77,84, 109,115,135],
  [50,57,51, 83,79,82, 111,113,131],
  [50,59,54, 84,82,82, 113,113,128],
  [50,61,57, 85,85,84, 114,115,127],
  [49,62,60, 85,87,87, 115,118,128],
  [48,62,63, 84,88,91, 115,121,131],
  [48,61,64, 83,88,95, 114,124,136],
  [48,61,65, 83,88,98, 114,126,141]
];

// Pixel inking between successive knots. Each knot gives x, the upper
// contour and the local lock thickness. Overshoot makes tapered flyaways.
function inkLock(dot,knots,rim,seed){
  const shade=[0x090610,0x100b1a,0x181125,0x241932,0x30203b,0x44273c];
  const edge=[0x471827,0x8a3028,0xea5920,0xff9824,0xffd54d];
  const spline=(a,b,c,d,t)=>b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)));
  let previous;
  for(let j=0;j<knots.length-1;j++){
    const b=knots[j],c=knots[j+1],a=knots[j-1]||b,d=knots[j+2]||c;
    for(let x=b[0];x<c[0];x++){
      const t=(x-b[0])/(c[0]-b[0]);
      const at=i=>Math.round(spline(a[i],b[i],c[i],d[i],t));
      const y=at(1),depth=Math.max(1,at(2));
      const shine=Math.max(0,1-Math.abs(x-rim)/26);
      const light=shine>0?edge[Math.floor(shine*4)]:shade[2];
      if(previous!==undefined){
        for(let v=Math.min(previous,y)+1;v<Math.max(previous,y);v++)dot(x,v,light);
      }
      previous=y;
      for(let k=0;k<depth;k++){
        const f=k/depth,grain=(x*7+k*3+seed)%9;
        let col=shade[0];
        if(f<.54)col=shade[1];
        if(f<.28&&depth>3)col=shade[2];
        if(f>.06&&f<.22&&grain<7)col=shade[3];
        if(f>.55&&f<.68&&grain>1)col=shade[1];
        if(k===1&&shine>.1)col=shade[5];
        if(k===0)col=light;
        dot(x,y+k,col);
      }
    }
  }
}
function hair(i){
  const [a,b,c,d,e,f,g,h,k]=gust[i];
  return cel(573,25,99,172,dot=>{
    // Back curl, broken outline and a narrow sunset edge.
    inkLock(dot,[[597,34,1],[613,34,7],[629,a-3,8],[644,b-5,4],[657,c-6,2],[671,c+1,1]],637,1);
    inkLock(dot,[[580,38,1],[602,33,11],[618,38,19],[636,a+4,20],[651,b+1,16],[671,c,11]],645,3);
    inkLock(dot,[[589,38,1],[611,40,8],[630,a+8,14],[650,b+9,13],[671,c+16,8]],681,2);
    inkLock(dot,[[594,56,1],[610,58,11],[629,d-9,16],[645,e-6,14],[671,f-5,11]],680,1);
    inkLock(dot,[[574,49,1],[586,54,5],[605,56,11],[619,66,18],[635,d,18],[650,e,18],[671,f,19]],0,2);
    inkLock(dot,[[583,57,1],[606,62,6],[622,d-3,6],[638,d+8,5],[660,e+8,3],[671,f+9,1]],676,0);
    inkLock(dot,[[590,78,1],[599,93,7],[623,g-5,18],[646,h-10,21],[671,k-10,15]],0,4);
    inkLock(dot,[[585,91,1],[593,102,6],[613,g,11],[635,h,12],[650,k-2,8],[671,k+9,4]],678,3);
    inkLock(dot,[[604,109,1],[622,119,6],[641,h+20,8],[656,k+16,5],[671,k+32,1]],684,5);
    inkLock(dot,[[600,105,1],[616,g+10,3],[640,h+13,3],[653,k+12,1],[671,k+19,1]],0,1);
  });
}

const skin={a:0x410806,b:0x6d0f08,c:0x8d1811,d:0xab2c0f,e:0xc7440b,
  f:0xfc8d18,g:0xfdd17b,h:0xffeda6,k:0x190612,l:0x412019,m:0x9c511d};
const eyes=[
  ['..ccccccccc.','.ddaakkkkaa.','ebkhklmgbb..','.dalkmfe....','..ebe.......'],
  ['..ccccccccc.','.ddaakkkkaa.','ebklhkmgab..','.dealme.....','..ebe.......'],
  ['..ccccccccc.','.dddccbbba..','ebakkkkkab..','.dabbmee....','..eee.......'],
  ['..ccccccccc.','.ddeedccc...','eeddddbba...','.bkkkkka....','..ebe.......']
];
function eye(i){return cel(552,61,12,5,(_dot,_run,stamp)=>stamp(552,61,eyes[i],skin));}

export const lockCount=gust.length;
// Scarlet hibiscus pinned just above the temple. The throat is the
// shared anchor for the petal highlights and the visitor's bill.
export const blossom={x:578,y:41};
function hibiscus(i){
  const {x,y}=blossom;
  return cel(x-14,y-14,36,32,(dot,run,stamp)=>{
    const palette={k:0x340d26,b:0x700d29,d:0xaa1029,r:0xe0192b,f:0xff4133,
      l:0xff8044,h:0xffcc63,g:0x0a3234,v:0x12604e,t:0x37935c,m:0x90b947};
    const paint=(dx,dy,rows)=>stamp(x+dx,y+dy,rows,palette);
    paint(4,-12,[
      '............mmtt','.........mmtttvg','.......mttttvvvg','.....mtvvtmvvvg',
      '....tvvtttvvvgg','...tvtttvvvvgg','..vtttvvvvgg','..ttvvgggg']);
    paint(3,3,[
      'ggtttttgg','gvvvvvmtttgg','ggvvvvtttmttgg','..gggvvvvttttgg',
      '....ggggvvvvtttg','........gggggvvvg','.............ggggg']);
    paint(-13,-13,[
      '..........hhll..llk',
      '........hlffffllffrk',
      '.......hffrrfffrfrdk',
      '.......lfrrdrfrrrddk',
      '......klfrddrrfrddbk..lll',
      '...hllkfrfrdrrfrdbbklhfffll',
      '..lffflkrrrddrrddbklffrrffrk',
      '.lffrrrrkdrddrddbkfrrrddrrrk',
      'hffrddrrrddrdddbdrrrddrrrddk',
      'lfrdddddrrdddbbdrddrrrdddbbk',
      'krrrddbddrrdbbbddrrdddbbbbk',
      '.drdddbbbdddbbbdddbbbbbbbk',
      'kdrdddbbbbdbkkbbbbddddrrrdk',
      'kdddbbbbbbbkkkbbdrffrrrrrrdk',
      '.kbbbdrrrdbbkkbddrrrddrrfrdk',
      '..kkdfffrrdbbbddbddddrrrrddk',
      '...lffrrrdddbbdrdbbbdddrddbk',
      '..lffrrdddrdbbdrrrddbbdddbk',
      '..frrdddrrddbbddrrrdddbbbk',
      '..rrdddrrddbkbbdrdrrddkkk',
      '..drddrrrdbkkdrdrrdrrdk',
      '...ddrrddbk.kdrddrrdrdk',
      '...kbddbbk..kdrddrrrddk',
      '.....kkk.....bdrddrddbk',
      '.............kdddrddbk',
      '...............kbbbk']);
    paint(-3,-2,['...lhl','..lhhl','.lhhl','..fl']);
    if(i){
      const light=i===2?0xfffbd3:0xffd259;
      run(x-2,y,5,light);run(x,y-2,1,light);
      dot(x,y-1,light);dot(x,y+1,light);dot(x,y+2,light);
    }
  });
}
export const painters={hair,eye,hibiscus};

// A vervain hummingbird-inspired visitor. Pivot at the breast. The far
// wing crosses behind the neck before the near wing finishes its stroke.
const plumage={
  k:0x1e122a,p:0x44304b,i:0x184856,b:0x126573,g:0x09847d,t:0x19b699,
  j:0x83e899,y:0xffcf69,w:0xfff5cf,s:0xe58743,h:0x915045,r:0x6b4557,
  a:0xad6060,m:0xf6ac72,v:0x361e38,e:0x7b8280,l:0xffe6a6
};
const wings=[
  [-11,-16,[
    'mv','mav','smrv','smarv','hmparv','vrmrrrv','vraprrrv','.vraipprv',
    '.vrarippv','..vparippv','...vpreibv','...vvrigbbv','....vpibigv','.....vktgbv','......vibiv','.......vkk']],
  [-16,-11,[
    'mmmv','srrammv','.vparrammv','..vrparrraav','..vrrparppprav','....vrrprippprv','....vrrrppibbipv',
    '......vvpppibgtbv','.........vvipibgiv','...........vkkiiv','.............vkk']],
  [-17,-4,[
    '...........syyl','...ssmmmaaaaiitgv','vvarrrrppppibbbbv','..vvrpppiiiiiipvv','......vvvvvvvv']],
  [-15,-2,[
    '............vbiv','..........vbitgv','........vpiigbiv','......vpppbippv','....vrrprppipv',
    '..vrrrprrrpvv','.vaaarrrpvv','vaamravv','mmvv']],
  [-8,-2,[
    '......vibv','.....vbgtv','....vbigbv','...vpiibv','...vpipr','.vprprpv','.varprv','.vrrpv','varrv','vrrv','vav','mv']],
  [-4,-3,[
    '..vtgv','.vgtbv','vbigbv','vibipv','vrpipv','vrapv','vrppv','vrapv','varv','mav','mv']],
  [-14,-3,[
    '.........vvvitgv','......vrppibiibv','...varrppppiiiv','..vrrarrrrppvv','varrarrrpvv','mmraavvv','mmvv']],
  [-15,-8,[
    '..smmmyyy','smarrrrrrav','vparrrrppprrv','.vrpapprpiiipv','..vvprppiibiggv',
    '....vvpppppigtbv','......vvvpppibiv','..........vvvkk']],
  [-8,-15,[
    '...mv','..vav','..varv','.vrarv','.vrrrpv','vrprrpv','vpapprv','vrrpprpv','vpirrpiv',
    '.vpiiibiv','.vpibbgbv','..vkbggtv','...vibibv','....vkkv']]
];
function hummingbird(i,dip=0){
  return cel(-18,-17,38,31,(_dot,_run,stamp)=>{
    const draw=(x,y,rows)=>stamp(x,y,rows,plumage);
    const far=[8,0,1,2,3,4,5,7,8][i];
    const [x,y,shape]=wings[far];
    draw(x+3,y,shape);
    if(i===0||i===1||i>=7)draw(-12,2,[
      '.......kibkk','......kibkk','.....kibkk','....kibkk','...kibkk','..kikkk','.kikkkk','kwkk.k','wk..kw','...kw']);
    else draw(-13,1,[
      '.......kiibbk','.....kkibibk','...kkibibik','..kibiikkk','kwikkkkk','wk.kkkw','..kkw']);
    draw(-7,-7+dip,[
      '.........kyyyk','........kjjjgtk','.......kjggkwgk','......ktggbkkbk',
      '.....ktggbiywwk','....ktgtbiyswk','...kjtgbbiwyyk','..kjggbiiywhk',
      '.ktgbbieywwk','kbbibiywwwk','kikppihhhk','kkkikkkkk']);
    // Tilt the head and bill in two steps while the wings keep beating.
    if(dip===2)draw(8,-2,['kyyss','...kkshhh','.......kkvv','..........v']);
    else if(dip===1)draw(8,-3,['kyysss','....kkhhhvv']);
    else draw(8,-4,['kyyssshhhvv','....kkkk']);
    const [u,v,near]=wings[i];
    draw(u,v,near);
  });
}
painters.hummingbird=hummingbird;
painters.sip=i=>hummingbird(i%9,1+Math.floor(i/9));

// A new set of overlapping blades. The stalk is a single fixed pixel.
// Wind lifts one tip at a time and reveals the undersides.
const blades=[
  [0,0,0],[0,-1,1],[-1,-2,2],[-2,-3,3],[-3,-5,4],[-4,-6,4],
  [-5,-6,3],[-5,-5,2],[-4,-3,1],[-3,-1,0],[-2,1,-1],[-1,2,-2],
  [0,3,-2],[1,3,-2],[2,2,-1],[2,1,-1],[1,1,0],[1,0,0]
];
function leaves(i){
  const [a,b,c]=blades[i];
  return cel(579,286,111,83,dot=>{
    function blade(x,y,dx,dy,arch,width,glow){
      const sign=Math.sign(dx),length=Math.abs(dx);
      for(let j=0;j<=length;j++){
        const u=j/length,v=4*u*(1-u);
        const mid=Math.round(y+dy*u-arch*v);
        const top=Math.round(mid-width*v*.45);
        const bottom=Math.round(mid+width*v*.55);
        for(let r=top;r<=bottom;r++){
          const rib=(r-mid+sign*j+60)%8;
          let col=r<mid?0x345920:0x123d26;
          if(rib<2)col=r<mid?0x466522:0x20492a;
          if(r===mid)col=0x0b3024;
          if(r===top)col=glow&&u>.4?0xdfaf26:0x68791e;
          if(r===bottom&&r!==top)col=0x0a2a23;
          if(u>.75&&glow&&r<mid)col=0x929428;
          dot(x+j*sign,r,col);
        }
      }
    }
    blade(649,359,-31,-49+a,6,12,false);
    blade(650,359,35,-58+c,7,13,false);
    blade(649,360,-59,-30+b,18,14,true);
    blade(650,362,37,-44+a,10,15,true);
    blade(648,363,-39,-17+c,11,12,false);
  });
}
function shell(i){
  const glint=[0xeca879,0xffce89,0xffe59c,0xfffac9,0xffffdf];
  return cel(574,78,16,18,(dot,run)=>{
    const r=[0,1,2,3,4,2,1,0][i];
    const x=578+(i>>1),y=86-(i>>1);
    run(x-r,y,r*2+1,glint[r]);
    for(let j=-r;j<=r;j++)dot(x,y+j,glint[r]);
  });
}
// The upper bough carries small leaves with different exposed faces.
// At the end of the gust each blade rolls edge-on before opening again.
function bough(i){
  const [a,b,c]=blades[i];
  return cel(348,0,108,73,(dot,run)=>{
    function leaf(x,y,lean,len,breadth,warm){
      for(let j=0;j<=len;j++){
        const u=j/len;
        const mid=x+Math.round(lean*u*u+1.5*Math.sin(u*Math.PI));
        const spread=Math.round(breadth*Math.sin(Math.PI*u));
        const left=Math.round(spread*(.78+.04*c));
        const lit=warm&&u>.58;
        run(mid-left,y+j,left+spread+1,warm?0x303217:0x131e18);
        run(mid,y+j,spread+1,lit?0x766014:warm?0x484314:0x243017);
        if(j%5<2&&left>1)run(mid-left+1,y+j,left-1,warm?0x484417:0x202715);
        if(spread>1){
          dot(mid,y+j,0x151814);
          dot(mid+spread,y+j,lit?0xffbb27:warm?0x8e711c:0x46451e);
          if(lit&&spread>2)dot(mid+spread-1,y+j,0xbb8b13);
        }
      }
    }
    leaf(364,10,-10+c,25,5,false);
    leaf(379,17,-7+a,30,6,false);
    leaf(394,26,-4+b,24,5,false);
    leaf(401,35,4+a,26+c,4,true);
    leaf(427,2,-5+a,17,4,false);
    leaf(435,2,2+b,24,4,true);
    leaf(443,6,4+c,25,4,true);
  });
}
function gull(i){
  const shade={k:0x372139,v:0x5b2e45,r:0x9e4653};
  const poses=[
    ['k.........k','.kk.....kk.','..kk...kk..','...vkkkv...'],
    ['...........','kk.......kk','..kk...kk..','...vkkkv...'],
    ['...........','...........','vkkk...kkkv','...vkkkv...'],
    ['...........','...........','..vk...kv..','vkkvkkkvkkv'],
    ['...........','...........','...........','..vkkkkkv..','.kk.....kk.','k.........k']
  ];
  return cel(-5,-3,11,6,(_dot,_run,stamp)=>stamp(-5,-3,poses[i],shade));
}
Object.assign(painters,{surf,leaves,bough,shell,gull});

// Two front-facing poses bridge the profile views as the bird banks.
function bank(i){
  return cel(-18,-17,38,31,(_dot,_run,stamp)=>{
    const [x,y,shape]=wings[i?0:2];
    stamp(x,y,shape,plumage);
    stamp(-x-shape.reduce((m,s)=>Math.max(m,s.length),0)+1,y,
      shape.map(row=>[...row.padEnd(i?11:17,'.')].reverse().join('')),plumage);
    stamp(-5,-8,[
      '...kyyyk...','..kjtttjk..','.kjgtgtgjk.','.tgkwgwkgt.','.igkkykkgi.',
      'kbiiyhyiiik','kitwyhywgtk','.igwwhwwgi.','.kiwyhywik.','..kwwywwk..',
      '...ihhhi...','...kbibk...','...kkikk...','...kkikk...','..kikkiik..','..kiikkik..','..wkk.kkw..'
    ],plumage);
  });
}
painters.bank=bank;

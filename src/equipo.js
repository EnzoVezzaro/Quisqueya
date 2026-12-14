// Weapons and armour, kept apart from the echo abilities in forja.js.
// Each piece belongs to the zones (eras) where it was really in use; the
// katana and the throwing knives are the two fantasy pieces and fit every era.
// [es, en, firstZone, lastZone, price [fiber, shell, amber], descEs, descEn]
export const arms=[
  ['Macana','Macana',0,7,[0,0,0],'Garrote taíno de madera dura, plano y tallado.','Flat, carved Taíno hardwood club.'],
  ['Hacha taína','Taíno axe',0,7,[3,1,0],'Hoja de piedra pulida atada a un mango de madera.','Polished stone blade lashed to a wooden haft.'],
  ['Arco ciguayo','Ciguayo bow',0,7,[3,2,0],'Los ciguayos de Samaná recibieron a Colón con flechas en 1493.','The Ciguayos of Samaná met Columbus with arrows in 1493.'],
  ['Espada toledana','Toledo sword',6,13,[4,3,1],'Espada de acero de Toledo, la de la conquista.','Toledo steel sword carried in the conquest.'],
  ['Ballesta','Crossbow',6,9,[4,4,1],'Lenta de cargar, certera a distancia.','Slow to load, accurate at range.'],
  ['Arcabuz','Arquebus',6,10,[5,4,2],'Arma de mecha: golpe fuerte, recarga lenta.','Matchlock gun: a heavy hit, a slow reload.'],
  ['Machete','Machete',8,29,[0,0,0],'Herramienta del campo y arma de los alzados.','Tool of the fields and weapon of every uprising.'],
  ['Mosquete','Musket',10,16,[6,4,2],'Fusil de chispa de las guerras del siglo XVIII.','Flintlock of the 18th-century wars.'],
  ['Lanza','Lance',12,18,[5,3,2],'Arma de los lanceros a caballo de la frontera.','Weapon of the mounted lancers of the border.'],
  ['Trabuco','Blunderbuss',12,18,[6,5,2],'Boca ancha: tres balines a corta distancia.','Wide muzzle: three pellets at short range.'],
  ['Sable','Sabre',14,21,[6,4,3],'Sable de caballería de la Independencia y la Restauración.','Cavalry sabre of Independence and the Restoration.'],
  ['Revólver','Revolver',18,29,[7,5,3],'Seis tiros, rápido y ligero.','Six shots, quick and light.'],
  ['Carabina','Carbine',19,24,[8,6,3],'Fusil de cerrojo, el de los gavilleros del Este.','Bolt-action rifle, as carried by the eastern gavilleros.'],
  ['Bazuca','Bazooka',23,24,[10,8,6],'Lanzacohetes de la guerra de 1965. Estalla en área.','Rocket launcher of the 1965 war. Explodes on impact.'],
  ['Pistola','Pistol',25,29,[7,5,4],'Pistola semiautomática moderna.','Modern semi-automatic pistol.'],
  ['Katana','Katana',0,29,[12,10,9],'Fantasía: hoja curva japonesa, larga y rápida.','Fantasy: a long, quick, curved Japanese blade.'],
  ['Cuchillos','Knives',0,29,[10,8,8],'Fantasía: abanico de tres cuchillos arrojadizos.','Fantasy: a fan of three throwing knives.']
];
// [es, en, firstZone, lastZone, hits absorbed, price, descEs, descEn]
export const armors=[
  ['Escaupil','Escaupil',0,9,1,[3,1,0],'Sayo de algodón acolchado que los españoles copiaron de los taínos.','Quilted cotton jacket the Spaniards copied from the Taíno.'],
  ['Coraza y morrión','Cuirass & morion',6,13,3,[7,5,3],'Peto de acero y casco de la conquista.','Steel breastplate and helmet of the conquest.'],
  ['Cuera','Leather coat',10,18,2,[5,3,2],'Chaqueta de cuero de varias capas.','Coat of layered leather.'],
  ['Casco de acero','Steel helmet',19,24,2,[6,4,3],'Casco militar del siglo XX.','20th-century army helmet.'],
  ['Chaleco antibalas','Body armour',23,29,3,[9,7,5],'Chaleco moderno de placas.','Modern plate carrier.']
];
// How each weapon attacks. dmg per hit, cool in seconds, reach in pixels
// (melee) or speed in px/s (missiles).
export const kinds=[
  {kind:'melee',dmg:2,cool:.34,reach:26},
  {kind:'melee',dmg:3,cool:.5,reach:24,heavy:true},
  {kind:'arrow',dmg:2,cool:.55,speed:430},
  {kind:'melee',dmg:3,cool:.36,reach:30},
  {kind:'bolt',dmg:3,cool:.8,speed:600},
  {kind:'shot',dmg:4,cool:1.1,speed:760,heavy:true},
  {kind:'melee',dmg:2,cool:.3,reach:26},
  {kind:'shot',dmg:4,cool:.95,speed:780,heavy:true},
  {kind:'thrust',dmg:3,cool:.45,reach:46},
  {kind:'spread',dmg:2,cool:1,speed:520},
  {kind:'melee',dmg:3,cool:.32,reach:30},
  {kind:'shot',dmg:2,cool:.3,speed:820},
  {kind:'shot',dmg:4,cool:.7,speed:860,heavy:true},
  {kind:'rocket',dmg:6,cool:1.6,speed:260,heavy:true},
  {kind:'shot',dmg:2,cool:.26,speed:840},
  {kind:'melee',dmg:3,cool:.28,reach:34},
  {kind:'fan',dmg:1,cool:.45,speed:480}
];
export const fits=(list,i,z)=>i>=0&&i<list.length&&z>=list[i][2]&&z<=list[i][3];
// Every era hands out one weapon for free: the macana until the African
// slave trade begins, then the machete.
export const starter=z=>z<8?0:6;
export const owns=(gear,i)=>!!(gear.arms&(1<<i));
export const wears=(gear,i)=>!!(gear.armors&(1<<i));
export const armsFor=z=>arms.map((_,i)=>i).filter(i=>fits(arms,i,z));
export const armorsFor=z=>armors.map((_,i)=>i).filter(i=>fits(armors,i,z));
// A revisit can carry gear from a later era. Only the period's own pieces
// show; otherwise the era's starter weapon and no armour.
export const weaponOf=(gear,z)=>fits(arms,gear.arm,z)&&owns(gear,gear.arm)?gear.arm:starter(z);
export const armorOf=(gear,z)=>fits(armors,gear.armor,z)&&wears(gear,gear.armor)?gear.armor:-1;
export const armorPoints=(gear,z)=>{const i=armorOf(gear,z);return i<0?0:armors[i][4];};

export function packArms(raw,zone){
  const owned=((raw?.arms>>>0)&0x1ffff)|1<<starter(zone);
  const worn=(raw?.armors>>>0)&31;
  const gear={arms:owned,armors:worn,arm:Number.isInteger(raw?.arm)?raw.arm:-1,armor:Number.isInteger(raw?.armor)?raw.armor:-1};
  return {...gear,arm:weaponOf(gear,zone),armor:armorOf(gear,zone)};
}

// Forge or equip. Pressing Z on the armour already worn takes it off.
export function forgeArm(g,list,i){
  const b=g.gear,weapon=list===arms,bits=weapon?'arms':'armors',slot=weapon?'arm':'armor';
  if(!fits(list,i,g.zone))return 'locked';
  if(!(b[bits]&(1<<i))){
    const needs=list[i][weapon?4:5];
    if(needs.some((n,j)=>n>b.stock[j]))return 'short';
    needs.forEach((n,j)=>b.stock[j]-=n);
    b[bits]|=1<<i;
  }else if(!weapon&&b.armor===i){
    b.armor=-1;g.armor=0;
    return 'off';
  }
  b[slot]=i;
  if(!weapon)g.armor=armorPoints(b,g.zone);
  return 'ready';
}

// The forge's three shelves: echo abilities and charms, then the era's
// weapons, then its armour. Returns catalogue indices.
export const shelves=['echoes','arms','armors'];
export const shelf=(tab,z)=>tab===1?armsFor(z):tab===2?armorsFor(z):[0,1,2,3,4,5,6,7,8,9];

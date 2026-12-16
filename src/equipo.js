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
  ['Trabuco','Blunderbuss',12,18,[6,5,2],'Boca ancha, como el mortero de mano: lanza una granada que estalla.','Wide-mouthed like a hand mortar: lobs a grenade that bursts.'],
  ['Sable','Sabre',14,21,[6,4,3],'Sable de caballería de la Independencia y la Restauración.','Cavalry sabre of Independence and the Restoration.'],
  ['Revólver','Revolver',18,29,[7,5,3],'Seis tiros, rápido y ligero.','Six shots, quick and light.'],
  ['Carabina','Carbine',19,24,[8,6,3],'Fusil de cerrojo, el de los gavilleros del Este.','Bolt-action rifle, as carried by the eastern gavilleros.'],
  ['Bazuca','Bazooka',23,24,[10,8,6],'Lanzacohetes de la guerra de 1965. Estalla en área.','Rocket launcher of the 1965 war. Explodes on impact.'],
  ['Pistola','Pistol',25,29,[7,5,4],'Pistola semiautomática moderna.','Modern semi-automatic pistol.'],
  ['Katana','Katana',0,29,[12,10,9],'Fantasía: hoja curva japonesa, larga y rápida.','Fantasy: a long, quick, curved Japanese blade.'],
  ['Cuchillos','Knives',0,29,[10,8,8],'Fantasía: abanico de tres cuchillos arrojadizos.','Fantasy: a fan of three throwing knives.']
];
// [es, en, firstZone, lastZone, hits absorbed, price, descEs, descEn, perk]
// New pieces go at the end: saves keep the worn outfit by index.
export const armors=[
  ['Escaupil','Escaupil',0,9,1,[3,1,0],'Sayo de algodón acolchado que los españoles copiaron de los taínos.','Quilted cotton jacket the Spaniards copied from the Taíno.','guard'],
  ['Coraza y morrión','Cuirass & morion',6,13,3,[7,5,3],'Peto de acero y casco de la conquista.','Steel breastplate and helmet of the conquest.','guard'],
  ['Cuera','Leather coat',10,18,3,[5,3,2],'Casaca sin mangas de siete capas de cuero, de lanceros de frontera.','Sleeveless coat of seven layers of hide, worn by border lancers.','hp'],
  ['Casco de acero','Steel helmet',19,24,2,[6,4,3],'Casco militar del siglo XX.','20th-century army helmet.','guard'],
  ['Chaleco antibalas','Body armour',23,29,3,[9,7,5],'Chaleco moderno de placas.','Modern plate carrier.','hp'],
  ['Bija y jagua','Bija and jagua',0,7,0,[2,0,0],'Pintura roja de achiote y negra de jagua, para la guerra.','Red annatto and black genipap body paint, worn for war.','run'],
  ['Guanín','Guanín',0,7,1,[3,2,1],'Disco de oro y cobre de los caciques, traído de tierra firme.','Gold-copper disk of the caciques, traded from the mainland.','charge'],
  ['Cinturón de cemí','Cemí belt',0,7,1,[4,2,1],'Faja de algodón y conchas con rostro de cemí, como la de Viena.','Cotton and shell belt with a cemí face, like the one in Vienna.','hp'],
  ['Penacho y ligas','Feathers and bands',0,7,1,[3,2,1],'Plumas de cotorra y guacamaya; ligas de algodón bajo la rodilla.','Parrot and macaw feathers; cotton bands below the knee.','jump'],
  ['Camisa de amuletos','Amulet war shirt',7,13,2,[5,3,2],'Tiras de algodón con amuletos de cuero, de guerreros mandinga y wolof.','Strip cotton covered in leather amulets, of Mande and Wolof fighters.','guard'],
  ['Amuletos de cuero','Leather amulets',7,18,1,[3,2,1],'Bolsas de mandinga al pecho y la cintura, del Caribe colonial.','Mandinga pouches at chest and hip, of the colonial Caribbean.','pace'],
  ['Bandolera de cauris','Cowrie bandolier',7,17,1,[3,3,1],'Conchas de cauri, moneda y amparo en África occidental y central.','Cowrie shells, money and protection in West and Central Africa.','run']
];
// What each outfit improves, and by how much.
export const perks={
  guard:{es:'Más tiempo a salvo',en:'Longer safety',inv:.6},
  hp:{es:'+1 corazón',en:'+1 heart',hp:1},
  run:{es:'Corre un 10 % más',en:'Runs 10% faster',run:1.1},
  jump:{es:'Salta un 8 % más',en:'Jumps 8% higher',jump:1.08},
  charge:{es:'El eco carga antes',en:'Faster echo charge',charge:.5},
  pace:{es:'Arma un 20 % más rápida',en:'Weapon 20% faster',pace:.8}
};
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
  {kind:'bomb',dmg:3,cool:1.1,speed:340,heavy:true},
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
// The perk of the outfit worn in this era, or an empty one.
export const perkOf=(gear,z)=>{const i=gear?armorOf(gear,z):-1;return i<0?{}:perks[armors[i][8]];};

export function packArms(raw,zone){
  const owned=((raw?.arms>>>0)&0x1ffff)|1<<starter(zone);
  const worn=(raw?.armors>>>0)&(1<<armors.length)-1;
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

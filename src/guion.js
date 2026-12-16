// QUISQUEYA · canonical narration script. Every spoken or captioned line has a
// stable id shared by both languages, a speaker, a priority, the event that
// can trigger it and how it relates to the record:
//   hecho    · documented fact, with a source
//   lectura  · interpretation, phrased as such ("se suele interpretar")
//   ficcion  · invented scene or character
// The narrator, La Memoria de Quisqueya, speaks in the third person and in the
// past, never quotes a historical person and never claims to know anyone's
// private thoughts. Characters are fiction; historical people are named only
// by the narrator. See NARRATOR_PERSONALITY.md and NARRATIVE_BIBLE.md.
import {stories} from './relato.js';
import {voices} from './conuco.js';
import {dialogue} from './legado.js';
import {eraCast,neighborCast} from './generaciones.js';
import {leadRole} from './pasos.js';

export const P={cinematic:100,story:90,character:80,discovery:70,environment:60,optional:40,ambient:20};

const speakers={
  memoria:['LA MEMORIA','MEMORY'],
  vecina:['VECINA','NEIGHBOR'],
  vecino:['VECINO','NEIGHBOR'],
  abuela:['ABUELA','GRANDMOTHER']
};
export function speakerName(who,lang){
  return speakers[who]?.[lang]??who.toUpperCase();
}

// The seven acts. A chapter that opens an act gets a title shot before its
// chapter card. Tone guides the narrator's performance (VOICE_DIRECTION).
export const acts=[
  {from:0,n:'I',title:['La isla ancestral','The ancestral island'],tone:'calidez, curiosidad, descubrimiento'},
  {from:6,n:'II',title:['Conquista y transformación','Conquest and transformation'],tone:'incertidumbre; después, seriedad y contención'},
  {from:10,n:'III',title:['Una isla dividida','A divided island'],tone:'reflexión, complejidad'},
  {from:16,n:'IV',title:['El nacimiento de una república','Birth of a republic'],tone:'aspiración con incertidumbre; perseverancia'},
  {from:18,n:'V',title:['Poder y resistencia','Power and resistance'],tone:'tensión, empatía, contención'},
  {from:25,n:'VI',title:['Democracia vigilada','Democracy under watch'],tone:'tensión política, ironía contenida, sin consignas'},
  {from:29,n:'VII',title:['Pan y circo','Bread and circuses'],tone:'observación crítica, humor cansado'}
];
export const actOf=z=>[...acts].reverse().find(a=>z>=a.from);
export const opensAct=z=>acts.some(a=>a.from===z&&z>0);

const lines=[];
// The neighbor who speaks in zone z: label by the drawn person's gender,
// voice by gender and age (VOICE_REGISTRY.json profiles).
export function neighborOf(z){
  const c=neighborCast[z],who=c.toLowerCase()==='f'?'vecina':'vecino';
  return {who,voice:c===c.toUpperCase()?who+'.mayor':who};
}
function line(id,who,priority,on,es,en,extra={}){
  const l={id,who,priority,on,es,en,kind:'ficcion',...extra};
  lines.push(l);return l;
}
// New narration waits for a reviewer: review 'cotejado' only where the text
// and its source come from passages already checked in HISTORICAL_CLAIMS.json.
const memoria=(id,priority,on,es,en,extra)=>line(id,'memoria',priority,on,es,en,{kind:'hecho',review:'pendiente',...extra});

// ---------------------------------------------------------------- Opening
// The first time the game opens. Shots and art live in cinematica.js.
const open='OPENING';
memoria('apertura.memoria',P.cinematic,open,'Esta tierra tiene memoria.','This land remembers.',{kind:'lectura',zone:0});
memoria('apertura.antes',P.cinematic,open,
  'Mucho antes de 1492, esta isla ya tenía una historia. Sus habitantes navegaban sus costas, cultivaban sus tierras y levantaban aldeas entre montañas, ríos y bosques.',
  'Long before 1492, this island already had a history. Its people sailed its coasts, farmed its land and built villages among mountains, rivers and forests.',
  {zone:0,src:'Cassá · pp. 14–18'});
memoria('apertura.canoas',P.cinematic,open,
  'En canoas talladas de un solo tronco cruzaban el mar hacia las islas vecinas. Llevaban personas, productos y noticias.',
  'In canoes carved from a single trunk they crossed to the neighboring islands, carrying people, goods and news.',
  {zone:0,src:'Rouse · The Tainos (1992)'});
memoria('apertura.nombres',P.cinematic,open,
  '¿Cómo llamaban a la isla quienes vivían aquí? En las crónicas europeas quedaron varios nombres. Ayití, Bohío y Quisqueya.',
  'What did the people who lived here call their island? European chroniclers wrote down several names. Ayití, Bohío and Quisqueya.',
  {review:'pendiente',zone:0,src:'Pedro Mártir · Décadas III, VII  /  Colón · primer viaje'});
memoria('apertura.dudas',P.cinematic,open,
  'Los cronistas no siempre estuvieron de acuerdo. A Quisqueya se le ha dado el sentido de «madre de todas las tierras». Su significado original sigue en discusión.',
  'The chroniclers disagreed. Some have interpreted Quisqueya as “mother of all lands.” What the name originally meant is still open to debate.',
  {review:'pendiente',zone:0,kind:'lectura',src:'Pedro Mártir · Décadas III, VII  /  Balcácer, Diario Libre (2012)'});
memoria('apertura.yai',P.cinematic,open,
  'Esta es Yaí. Vive en un yucayeque junto al río. Anoche el río creció y se llevó parte de la cosecha.',
  'This is Yaí. She lives in a village by the river. Last night the river rose and took part of the harvest.',
  {zone:0,kind:'ficcion'});
line('apertura.yai.voz','Yaí',P.cinematic,open,
  'Si rescatamos la yuca, habrá casabe para todo el batey.',
  'If we save the cassava, there will be casabe for the whole village.',{zone:0});
memoria('apertura.relevo',P.cinematic,open,
  'Lo que ella siembre y guarde pasará de mano en mano durante más de quinientos años. Nuestra historia comienza aquí.',
  'What she plants and keeps will pass from hand to hand for more than five hundred years. Our story begins here.',
  {zone:0,kind:'ficcion'});

// ---------------------------------------------------------------- Chapter I
// The benchmark chapter. Places are in tiles, [from,to] along each area.
const here=(id,zone,at,priority,es,en,extra)=>memoria(id,priority,'LOCATION_DISCOVERED',es,en,{zone,at,...extra});
const found=(zone,es,en,extra)=>memoria('c01.hallazgo.'+zone,P.discovery,'HISTORICAL_ARTIFACT_FOUND',es,en,{zone,...extra});
const rest=(zone,es,en,extra)=>memoria('c01.descanso.'+zone,P.optional,'SAFE_ZONE_ENTERED',es,en,{zone,...extra});

here('c01.yuca',0,[14,40],P.discovery,
  'La yuca amarga es venenosa si se come cruda. Rallada, exprimida y cocida en el burén, se convertía en casabe, un pan que se conservaba por mucho tiempo.',
  'Bitter cassava is poisonous raw. Grated, squeezed and baked on the burén griddle, it became casabe, a bread that kept for a long time.',
  {src:'Cassá · pp. 14–18'});
found(0,'El casabe viajaba bien en las canoas. Más de quinientos años después, todavía se hornea en la República Dominicana.',
  'Casabe traveled well by canoe. More than five hundred years later, it is still baked in the Dominican Republic.',
  {src:'Cassá · pp. 14–18'});
here('c01.montones',0,[88,112],P.optional,
  'Los conucos se sembraban en montones de tierra suelta. Así corría el agua de la lluvia y la raíz no se pudría.',
  'Conucos were planted in mounds of loose earth, so rainwater drained away and the roots did not rot.',
  {src:'Rouse · The Tainos (1992)'});
rest(0,'Las crónicas llaman yucayeque a una aldea como esta. Las casas redondas eran bohíos; la del cacique, más grande, se llamaba caney.',
  'The chronicles call a village like this a yucayeque. The round houses were bohíos; the cacique’s larger house was the caney.',
  {src:'Fernández de Oviedo · Historia general y natural'});

here('c01.batey',1,[10,40],P.environment,
  'El batey era la plaza de la aldea. Allí se jugaba a la pelota sin usar las manos: solo con caderas, hombros y rodillas.',
  'The batey was the village plaza. The ball game was played there without hands: only hips, shoulders and knees.',
  {src:'Fernández de Oviedo · Historia general y natural'});
found(1,'Los cronistas se asombraron de esta pelota. Estaba hecha con resinas vegetales y rebotaba mucho más que las que ellos conocían.',
  'The chroniclers marveled at this ball. It was made with plant resins and bounced far higher than any they knew.',
  {src:'Fernández de Oviedo · Historia general y natural'});
here('c01.areito',1,[118,150],P.environment,
  'En el batey también se celebraban areítos, cantos y bailes en grupo. Según los cronistas, así se recordaba la historia de los antepasados.',
  'The batey also hosted areítos, group songs and dances. According to the chroniclers, this was how the ancestors’ history was remembered.',
  {src:'Fernández de Oviedo · Historia general y natural'});
rest(1,'Una mujer también podía ser cacica. Anacaona, en Jaragua, es la más recordada.',
  'A woman could also be a cacica. Anacaona of Jaragua is the best remembered.',
  {src:'Cassá · pp. 14–18'});

here('c01.rio',2,[8,30],P.environment,
  'Los ríos daban agua, pescado y camino. Muchos ríos dominicanos conservan nombres de origen taíno, como Ozama, Yaque o Haina.',
  'Rivers gave water, fish and a road. Many Dominican rivers keep names of Taíno origin, such as Ozama, Yaque and Haina.',
  {src:'Tejera · Palabras indígenas (1935)'});
found(2,'Una canoa se tallaba de un solo tronco, con fuego y hachas de piedra. Según Colón, en algunas cabían más de cuarenta personas.',
  'A canoe was carved from one trunk with fire and stone axes. According to Columbus, some held more than forty people.',
  {src:'Colón · Diario, 13 de octubre de 1492'});
rest(2,'La palabra canoa llegó al español desde estas islas, igual que hamaca, barbacoa o maíz.',
  'The word canoe reached Spanish from these islands, like hammock, barbecue and maize.',
  {src:'Tejera · Palabras indígenas (1935)'});

here('c01.cueva',3,[4,30],P.environment,
  'En las cuevas de la isla todavía se ven pinturas y grabados en la roca. Nadie sabe con certeza qué decían. Alguien quiso dejarlas ahí.',
  'The island’s caves still hold paintings and carvings on the rock. No one knows for sure what they said. Someone wanted them there.',
  {kind:'lectura',src:'Florida Museum · Caribbean Archaeology'});
found(3,'Las piedras de tres puntas se asocian con los cemíes, presencias sagradas. Muchos las relacionan con la fertilidad de la tierra; su uso exacto sigue en discusión.',
  'Three-pointed stones are linked to cemís, sacred presences. Many relate them to the fertility of the land; their exact use is still debated.',
  {kind:'lectura',src:'The Met · 314309'});
here('c01.origen',3,[130,160],P.environment,
  'Fray Ramón Pané recogió un relato taíno: los primeros seres humanos salieron de una cueva. Es uno de los pocos que se conservaron por escrito.',
  'Friar Ramón Pané recorded a Taíno story: the first human beings came out of a cave. It is one of the few written down.',
  {src:'Pané · Relación acerca de las antigüedades de los indios'});
rest(3,'Pané escribió hacia 1498, por encargo de Colón. Su texto original se perdió; lo conocemos por copias y traducciones.',
  'Pané wrote around 1498 at Columbus’s request. His original text is lost; we know it through copies and translations.',
  {src:'Pané · ed. Arrom (1974)'});

here('c01.manglar',4,[6,30],P.optional,
  'Entre las raíces del manglar se crían peces, cangrejos y ostras. Cuando el conuco fallaba, la costa seguía dando de comer.',
  'Fish, crabs and oysters grow among the mangrove roots. When the garden failed, the coast still fed people.',
  {kind:'lectura'});
found(4,'Las vasijas taínas llevan caras y animales modelados en las asas. Cada pieza servía para algo y, a la vez, contaba algo.',
  'Taíno vessels carry faces and animals modeled on their handles. Each piece had a use and, at the same time, told something.',
  {kind:'lectura',src:'The Met · 316831'});
here('c01.antillas',4,[90,124],P.environment,
  'Desde esta costa, las canoas llegaban a Cuba, a Borikén y a Jamaica. La isla nunca estuvo aislada.',
  'From this coast, canoes reached Cuba, Borikén and Jamaica. The island was never isolated.',
  {src:'Rouse · The Tainos (1992)'});
rest(4,'En la isla vivían varios pueblos, no solo taínos. Las crónicas mencionan a los ciguayos, en el noreste, con una lengua propia.',
  'Several peoples lived on the island, not only Taínos. The chronicles mention the Ciguayos of the northeast, with a language of their own.',
  {src:'Las Casas · Apologética historia'});

here('c01.huracan',5,[6,30],P.environment,
  'Huracán es una palabra que el español tomó de estas islas. Quienes vivían aquí conocían bien la temporada de tormentas.',
  'Hurricane is a word Spanish took from these islands. The people here knew the storm season well.',
  {src:'Tejera · Palabras indígenas (1935)'});
found(5,'Una guaíza es una pequeña cara tallada en concha o piedra. Se suele interpretar como el rostro de una persona viva, y se ofrecía como regalo en alianzas.',
  'A guaíza is a small face carved in shell or stone. It is usually read as the face of a living person, and was offered as a gift to seal alliances.',
  {kind:'lectura',src:'The Met · 317825'});
rest(5,'Al otro lado del mar, mientras nadie en la isla lo sabía todavía, alguien preparaba barcos.',
  'Across the sea, though no one on the island knew it yet, someone was fitting out ships.',
  {kind:'lectura'});
memoria('c01.tormenta',P.story,'BOSS_ENCOUNTER_STARTED',
  'Cuando llegaba el temporal, la aldea se protegía unida.',
  'When the storm came, the village protected itself together.',
  {zone:5,kind:'ficcion',boss:true});
memoria('c01.calma',P.discovery,'BOSS_DEFEATED',
  'Pasó el temporal. Ninguna familia lo habría aguantado sola.',
  'The storm passed. No family could have weathered it alone.',
  {zone:5,kind:'lectura'});

// Neighbors speak to Yaí at the start of each area of chapter I.
voices.forEach(([es,en],z)=>{
  const {who,voice}=neighborOf(z);
  line('c01.vecina.'+z,who,P.character,'HISTORICAL_CHARACTER_MET',es,en,{zone:z,voice});
});

// Chapter I closes on the coast. Act II opens with the sails.
line('c01.cierre.velas','Yaí',P.cinematic,'CHAPTER_COMPLETED',
  'El mar amaneció en calma. Entonces vimos las velas.','The sea was still at dawn. Then we saw the sails.',{zone:5});
memoria('c01.cierre.memoria',P.cinematic,'CHAPTER_COMPLETED',
  'En pocos años llegarían el tributo obligatorio, la encomienda y las epidemias. La isla que Yaí conocía no volvería a ser la misma.',
  'Within a few years came compulsory tribute, the encomienda and epidemics. The island Yaí knew would never be the same.',
  {zone:5,kind:'lectura',src:'Cassá · pp. 21–25'});
line('c01.cierre.vasija','Yaí',P.cinematic,'CHAPTER_COMPLETED',
  'A mi hija le dejo esta vasija. Cuando le pregunten quién vivía aquí, que cuente lo que hicimos juntas.',
  'I leave this vessel to my daughter. When they ask who lived here, let her tell them what we did together.',{zone:5});

// ---------------------------------------------------------------- Acts
const actLine=(z,es,en,extra)=>memoria('acto.'+actOf(z).n,P.story,'ACT_STARTED',es,en,{zone:z,kind:'lectura',...extra});
actLine(6,'Los barcos trajeron el tributo, la encomienda y las enfermedades. También trajeron africanos esclavizados y una sociedad colonial que duraría siglos.',
  'The ships brought tribute, the encomienda and disease. They also brought enslaved Africans, and a colonial society that would last for centuries.');
actLine(10,'Lo que siguió fue una isla compartida a la fuerza: dos colonias, dos lenguas y una frontera que se movió más de una vez.',
  'What followed was an island shared by force: two colonies, two languages and a border that moved more than once.');
actLine(16,'Después de siglos de gobiernos ajenos, una generación decidió fundar un Estado propio. Fundarlo fue más fácil que sostenerlo.',
  'After centuries of rule from elsewhere, one generation set out to found a state of its own. Founding it was easier than keeping it.');
actLine(18,'La República sobrevivió. Ahora la pregunta era otra: quién la gobernaría, y para quién.',
  'The Republic survived. Now the question changed: who would govern it, and for whom.');
actLine(25,'Tras décadas de miedo, las urnas volvieron a decidir. El poder, sin embargo, siguió teniendo dueños fuera de la papeleta.',
  'After decades of fear, the ballot box decided again. Power, however, still had owners beyond the ballot.');
actLine(29,'Pan y circo. Una pantalla encendida, un barrio distraído y una obra que nunca termina. Lo que sigue es sátira.',
  'Bread and circuses. A screen switched on, a distracted neighborhood and a building that is never finished. What follows is satire.');

// ---------------------------------------------------------------- Chapters II–XXV
// [hallazgo, descanso, cierre], one zone each. Cierre states a consequence
// that leads to the next chapter instead of repeating the chapter card.
const chapters={
  6:[['Quienes remaban estas aguas se sabían la costa de memoria, ensenada por ensenada. Los barcos de Colón llevaron guías taínos a bordo.',
      'Those who paddled these waters knew the coast by heart, cove by cove. Columbus’s ships carried Taíno guides on board.','Colón · Diario del primer viaje'],
     ['Al principio hubo intercambio y regalos. En pocos años, el oro se volvió tributo obligatorio, exigido a cada persona mayor de catorce años.',
      'At first there was trade and gift-giving. Within a few years, gold became a compulsory tribute, demanded of everyone over fourteen.','Cassá · pp. 21–25'],
     ['El tributo continuó. Algunas comunidades buscaron refugio en las montañas. Otras dejaron de sembrar.',
      'Tribute continued. Some communities sought refuge in the mountains. Others stopped planting.','Cassá · pp. 23–25']],
  7:[['Las sierras del Bahoruco eran escarpadas y pocos conocían sus pasos. Ese conocimiento del terreno fue una de las armas de la resistencia.',
      'The Bahoruco ranges were steep and few knew their passes. That knowledge of the land was one of the resistance’s weapons.','Cassá · pp. 46–50'],
     ['La encomienda repartía a las personas indígenas entre colonos que debían instruirlas y, a cambio, exigían su trabajo. En la práctica, fue trabajo forzado. Enriquillo, cacique del Bahoruco, dirigió la resistencia que llevó a la paz de 1533.',
      'The encomienda assigned Indigenous people to colonists who were meant to instruct them and demanded their labor in return. In practice, it was forced labor. Enriquillo, cacique of Bahoruco, led the resistance that brought peace in 1533.','Cassá · pp. 46–50'],
     ['En 1503, los españoles ejecutaron a Anacaona, cacica de Jaragua. Cuando llegó la paz del Bahoruco, la población taína se había reducido drásticamente y los colonos ya buscaban mano de obra en África.',
      'In 1503, the Spanish executed Anacaona, cacica of Jaragua. By the time peace came to Bahoruco, the Taíno population had fallen drastically and colonists were already looking to Africa for labor.','Cassá · Historia de la RD']],
  8:[['Las personas traídas a la fuerza desde África llegaron sin pertenencias. Lo que conservaron, nombres, lenguas, oraciones y cantos, lo llevaban en la memoria.',
      'The people brought by force from Africa arrived with nothing. What they kept, names, languages, prayers and songs, they carried in memory.','Cassá · pp. 52–60'],
     ['Los ingenios de esta isla estuvieron entre los primeros de América. Su azúcar viajaba a Europa; el trabajo lo hacían personas esclavizadas. En el siglo XVI, Sebastián Lemba, esclavizado y fugado, dirigió una rebelión de cimarrones.',
      'This island’s sugar mills were among the first in the Americas. Their sugar went to Europe; enslaved people did the work. In the 16th century, Sebastián Lemba, enslaved and escaped, led a maroon rebellion.','Cassá · pp. 52–60'],
     ['Con el tiempo, el azúcar de la isla perdió mercado y muchos ingenios cerraron. La colonia se empobreció y el comercio ilegal se volvió necesario.',
      'In time, the island’s sugar lost its market and many mills closed. The colony grew poorer and smuggling became a necessity.','Cassá · Historia de la RD']],
  9:[['Una llave sin casa no abre nada. Aun así, quien la guarda recuerda de dónde la sacaron.',
      'A key without a house opens nothing. Still, whoever keeps it remembers where it came from.',null,'lectura'],
     ['Los barcos de España llegaban pocas veces, y el norte comerciaba con holandeses, ingleses y franceses. La Corona respondió despoblándolo.',
      'Spanish ships came rarely, so the north traded with the Dutch, English and French. The Crown’s answer was to empty it.','Cassá · pp. 68–69'],
     ['El norte y el oeste quedaron casi despoblados. En esas tierras vacías empezaron a instalarse cazadores y colonos franceses.',
      'The north and west were left almost empty. French hunters and settlers began to move onto that abandoned land.','Cassá · Historia de la RD']],
  10:[['Bucanero viene de bucán, una parrilla para ahumar carne. La carne venía de reses salvajes, descendientes del ganado que se quedó atrás.',
      'Buccaneer comes from boucan, a grill for smoking meat. The meat came from wild cattle descended from the herds left behind.','Cassá · Historia de la RD'],
     ['Durante casi un siglo, el oeste se pobló sin que ningún tratado lo reconociera. El papel llegó después que la gente.',
      'For almost a century, the west filled with settlers before any treaty recognized it. The paper came after the people.','Cassá · Historia de la RD','lectura'],
     ['En el siglo siguiente, la frontera entre las dos colonias se movió varias veces. El tratado de Aranjuez la fijó en 1777.',
      'Over the next century, the border between the two colonies shifted several times. The Treaty of Aranjuez fixed it in 1777.','Moya Pons · Manual de historia dominicana']],
  11:[['En el este, la riqueza se medía en reses. Los hatos vendían carne y cueros a la colonia francesa, que vivía de las plantaciones.',
      'In the east, wealth was counted in cattle. The ranches sold meat and hides to the French colony, which lived off its plantations.','Cassá · Historia de la RD'],
     ['Saint-Domingue se convirtió en una de las colonias más ricas del mundo. Esa riqueza descansaba sobre cientos de miles de personas esclavizadas.',
      'Saint-Domingue became one of the richest colonies in the world. That wealth rested on hundreds of thousands of enslaved people.','Dubois · Avengers of the New World'],
     ['Mientras el oeste acumulaba plantaciones y personas esclavizadas, el este seguía siendo tierra de hatos y pocos habitantes. Esa diferencia pesaría en las guerras que vinieron.',
      'While the west piled up plantations and enslaved people, the east remained a land of ranches and few inhabitants. That difference would weigh on the wars that followed.','Cassá · Historia de la RD']],
  12:[['Un decreto podía decir libertad y no cumplirse. En 1793, empujados por la insurrección, los comisionados franceses abolieron la esclavitud en Saint-Domingue.',
      'A decree could say freedom and not be honored. In 1793, pushed by the uprising, the French commissioners abolished slavery in Saint-Domingue.','Dubois · Avengers of the New World'],
     ['La revolución empezó en el norte de Saint-Domingue, entre personas esclavizadas que se organizaron. Terminó con el primer Estado independiente de América Latina.',
      'The revolution began in northern Saint-Domingue among enslaved people who organized themselves. It ended with the first independent state in Latin America.','Dubois · Avengers of the New World'],
     ['En 1795, por el tratado de Basilea, España cedió a Francia la parte oriental de la isla.',
      'In 1795, under the Treaty of Basel, Spain ceded the eastern part of the island to France.','Moya Pons · Manual de historia dominicana']],
  13:[['En 1801, Toussaint Louverture, líder de la revolución en Saint-Domingue, unificó la isla y declaró abolida la esclavitud en el este, por poco tiempo.',
      'In 1801, Toussaint Louverture, leader of the revolution in Saint-Domingue, unified the island and declared slavery abolished in the east, though not for long.','Moya Pons · Manual de historia dominicana'],
     ['A los años que siguieron a 1809 se les llamó la España Boba: la metrópoli apenas enviaba recursos y la colonia quedó empobrecida.',
      'The years after 1809 were called la España Boba, “foolish Spain”: the mother country sent almost nothing and the colony grew poor.','Cassá · Historia de la RD'],
     ['Cansados de la pobreza y del abandono, los criollos de Santo Domingo empezaron a hablar de independencia.',
      'Tired of poverty and neglect, Santo Domingo’s criollos began to talk of independence.','Cassá · Historia de la RD']],
  14:[['José Núñez de Cáceres encabezó la independencia de 1821. Su proyecto buscaba unirse a la Gran Colombia.',
      'José Núñez de Cáceres led the independence of 1821. His plan was to join Gran Colombia.','Moya Pons · Manual de historia dominicana'],
     ['La proclama de 1821 no abolió la esclavitud. Para muchas personas, la palabra independencia no cambió nada.',
      'The 1821 proclamation did not abolish slavery. For many people, the word independence changed nothing.','Moya Pons · Manual de historia dominicana'],
     ['La independencia de 1821 duró apenas unas semanas. En febrero de 1822, Jean-Pierre Boyer unificó la isla bajo el gobierno haitiano.',
      'The 1821 independence lasted only a few weeks. In February 1822, Jean-Pierre Boyer unified the island under Haitian rule.','Cassá · Historia de la RD']],
  15:[['Muchas historias de esta época se conservaron contadas de abuelas a nietos, porque a la mayoría de las personas esclavizadas se le negó la escritura.',
      'Many stories from this time survived told from grandmothers to grandchildren, because most enslaved people had been denied writing.',null,'lectura'],
     ['Bajo un solo gobierno, la isla vivió veintidós años de cambios: abolición, reparto de tierras y nuevos impuestos. En el este creció el deseo de un Estado propio.',
      'Under a single government, the island lived through twenty-two years of change: abolition, land distribution and new taxes. In the east, the wish for a state of its own grew.','Cassá · Historia de la RD'],
     ['En 1843, una revuelta derrocó a Boyer en Haití. En el este, los trinitarios, el grupo independentista, vieron su oportunidad.',
      'In 1843, a revolt overthrew Boyer in Haiti. In the east, the Trinitarios, the independence group, saw their chance.','Cassá · Historia de la RD']],
  16:[['La Trinitaria, fundada en 1838 por Juan Pablo Duarte y otros jóvenes, se organizó en secreto. Duarte, un joven de Santo Domingo, quería un país independiente.',
      'La Trinitaria, founded in 1838 by Juan Pablo Duarte and other young people, organized in secret. Duarte, a young man from Santo Domingo, wanted an independent country.','Cassá · Historia de la RD'],
     ['La República nació en guerra. Durante años, los gobiernos de Pedro Santana y Buenaventura Báez, dos caudillos rivales, se alternaron mientras el país defendía su frontera.',
      'The Republic was born at war. For years, the governments of Pedro Santana and Buenaventura Báez, two rival strongmen, took turns while the country defended its border.','Moya Pons · Manual de historia dominicana'],
     ['Entre guerras y deudas, algunos dirigentes buscaron la protección de una potencia extranjera. En 1861, Santana la encontró en España.',
      'Amid wars and debts, some leaders sought the protection of a foreign power. In 1861, Santana found it in Spain.','Moya Pons · Manual de historia dominicana']],
  17:[['En 1861, Pedro Santana anexó el país a España. La guerra que deshizo la anexión empezó en agosto de 1863, en Capotillo.',
      'In 1861, Pedro Santana annexed the country to Spain. The war that undid the annexation began in August 1863, at Capotillo.','Moya Pons · Manual de historia dominicana'],
     ['La Restauración se peleó en guerrillas desde los campos del Cibao. Fue una guerra de gente común que conocía su tierra.',
      'The Restoration was fought as a guerrilla war from the fields of the Cibao. It was a war of ordinary people who knew their land.','Moya Pons · Manual de historia dominicana'],
     ['La Restauración devolvió la soberanía, pero dejó un país arruinado y dividido entre caudillos. Gregorio Luperón, joven general restaurador, sería presidente años después.',
      'The Restoration brought back sovereignty, but left a ruined country divided among strongmen. Gregorio Luperón, a young Restoration general, would become president years later.','Cassá · Historia de la RD']],
  18:[['La aduana era la principal fuente de dinero del Estado. Por eso, quien la controlaba controlaba el país.',
      'Customs was the state’s main source of money. So whoever controlled it controlled the country.','Metz · Country Studies','lectura'],
     ['Tras la Restauración vinieron décadas de caudillos. Ulises Heureaux gobernó con mano dura y dejó una deuda externa enorme.',
      'Decades of strongmen followed the Restoration. Ulises Heureaux ruled with an iron hand and left an enormous foreign debt.','Metz · Country Studies'],
     ['Con las aduanas en manos extranjeras y los gobiernos endeudados, Estados Unidos invadió el país en mayo de 1916.',
      'With customs in foreign hands and governments deep in debt, the United States invaded the country in May 1916.','Metz · Country Studies']],
  19:[['Durante la ocupación crecieron los grandes ingenios de capital extranjero. Muchos campesinos perdieron sus tierras.',
      'During the occupation, large foreign-owned sugar mills expanded. Many peasants lost their land.','Metz · Country Studies'],
     ['En el este, grupos armados de campesinos resistieron a los marines. Las autoridades de ocupación los llamaron gavilleros.',
      'In the east, armed groups of peasants resisted the marines. The occupation authorities called them gavilleros.','Metz · Country Studies'],
     ['La ocupación terminó en 1924 con un gobierno electo. Pero las armas quedaron en manos de la Guardia que los marines habían creado.',
      'The occupation ended in 1924 with an elected government. But the weapons stayed with the Guard the marines had created.','Metz · Country Studies']],
  20:[['Horacio Vásquez gobernó desde 1924. Cuando prolongó su mandato, abrió una crisis que Rafael Leonidas Trujillo, jefe del Ejército, aprovechó.',
      'Horacio Vásquez governed from 1924. When he extended his term, he opened a crisis that Rafael Leonidas Trujillo, head of the army, exploited.','Metz · Country Studies'],
     ['En 1930, Trujillo llegó a la presidencia en unas elecciones marcadas por la intimidación.',
      'In 1930, Trujillo reached the presidency in an election marked by intimidation.','Metz · Country Studies'],
     ['Durante treinta y un años, Trujillo gobernó directamente o por medio de presidentes escogidos por él.',
      'For thirty-one years, Trujillo ruled directly or through presidents he chose.','Metz · Country Studies']],
  21:[['El régimen tenía oídos en todas partes. A los informantes se les llamaba calieses.',
      'The regime had ears everywhere. Informers were called calieses.','Metz · Country Studies'],
     ['En octubre de 1937, el régimen ordenó matar a miles de personas haitianas y dominicanas de origen haitiano en la frontera. Esa herida también es memoria de esta isla.',
      'In October 1937, the regime ordered the killing of thousands of Haitians and Dominicans of Haitian descent along the border. That wound is also this island’s memory.','Metz · Country Studies'],
     ['En noviembre de 1960, el régimen asesinó a las hermanas Mirabal, opositoras a la dictadura. Seis meses después, Trujillo murió en una emboscada.',
      'In November 1960, the regime murdered the Mirabal sisters, opponents of the dictatorship. Six months later, Trujillo died in an ambush.','Metz · Country Studies']],
  22:[['Tras la muerte de Trujillo volvieron los exiliados y surgieron partidos y periódicos. Por primera vez en treinta años, se podía imprimir una opinión.',
      'After Trujillo’s death, exiles returned and parties and newspapers appeared. For the first time in thirty years, an opinion could be printed.','Metz · Country Studies','lectura'],
     ['Juan Bosch, primer presidente electo tras la dictadura, impulsó la Constitución de 1963. Siete meses después de asumir, un golpe militar lo derrocó.',
      'Juan Bosch, the first elected president after the dictatorship, promoted the 1963 Constitution. Seven months into his term, a military coup overthrew him.','Metz · Country Studies'],
     ['Tras el golpe, un triunvirato gobernó el país. Muchos esperaban la vuelta de la Constitución.',
      'After the coup, a triumvirate ruled the country. Many waited for the Constitution to return.','Metz · Country Studies']],
  23:[['En abril de 1965, la radio fue un campo de batalla: los constitucionalistas pedían por las ondas el regreso de la Constitución de 1963.',
      'In April 1965, the radio was a battlefield: the constitutionalists used the airwaves to demand the return of the 1963 Constitution.','Metz · Country Studies'],
     ['Francisco Alberto Caamaño encabezó el bando constitucionalista. La intervención de Estados Unidos cambió el curso de la guerra.',
      'Francisco Alberto Caamaño led the constitutionalist side. The United States intervention changed the course of the war.','Metz · Country Studies'],
     ['Tras la guerra y la ocupación, se convocaron elecciones en 1966. Las ganó Joaquín Balaguer, antiguo colaborador de Trujillo.',
      'After the war and the occupation, elections were held in 1966. Joaquín Balaguer, a former Trujillo collaborator, won them.','Metz · Country Studies']],
  24:[['En esos años hubo periodistas perseguidos y asesinados. El columnista Orlando Martínez fue asesinado en 1975.',
      'In those years journalists were persecuted and killed. The columnist Orlando Martínez was murdered in 1975.','Metz · Country Studies'],
     ['Se construyeron carreteras, presas y edificios. Al mismo tiempo, muchos opositores fueron encarcelados, desaparecieron o murieron.',
      'Roads, dams and buildings went up. At the same time, many opponents were jailed, disappeared or were killed.','Metz · Country Studies'],
     ['Doce años de crecimiento y represión terminaron en las urnas. Contar los votos se volvió, otra vez, un acto de valentía.',
      'Twelve years of growth and repression ended at the ballot box. Counting votes became, once again, an act of courage.','Metz · Country Studies','lectura']],
  25:[['En marzo de 1988, Balaguer visitó a Reagan en la Casa Blanca para recuperar la cuota azucarera. Las ventas de azúcar a Estados Unidos habían caído de 500.000 toneladas en 1983 a 125.000 en 1988.',
      'In March 1988, Balaguer visited Reagan at the White House to win back the sugar quota. Sugar sales to the United States had fallen from 500,000 tons in 1983 to 125,000 in 1988.','Reagan Library · 25/3/1988  /  NotiSur (1988)'],
     ['Washington ofrecía otra salida: las zonas francas. Con la Iniciativa de la Cuenca del Caribe de 1984, su empleo pasó de 36.000 a casi 100.000 personas entre 1985 y 1989.',
      'Washington offered another way out: free-trade zones. With the 1984 Caribbean Basin Initiative, their workforce grew from 36,000 to almost 100,000 between 1985 and 1989.','Library of Congress · Country Studies, zonas francas'],
     ['Durante el embargo de la ONU contra Haití, Estados Unidos retiró visas a oficiales dominicanos de la frontera. Tras la elección de 1994, Balaguer aceptó militares estadounidenses en la línea fronteriza.',
      'During the UN embargo on Haiti, the United States revoked the visas of Dominican border officers. After the 1994 election, Balaguer accepted US military personnel along the border.','E. Sagás (2001)  /  Los Angeles Times, 3/8/1994']],
  26:[['En 2005, Quirino Paulino fue extraditado a Estados Unidos. Había sido capitán del Ejército y donaba dinero a campañas y obras de varios partidos.',
      'In 2005, Quirino Paulino was extradited to the United States. He had been an army captain and gave money to campaigns and projects of several parties.','Diario Libre, 18/2/2005  /  InSight Crime (2015)'],
     ['Entre 2003 y 2004, unos 300 soldados dominicanos sirvieron en Irak en una brigada bajo mando español. Hipólito Mejía los retiró en abril de 2004, en plena campaña electoral.',
      'In 2003 and 2004, about 300 Dominican soldiers served in Iraq in a Spanish-led brigade. Hipólito Mejía withdrew them in April 2004, in the middle of his election campaign.','BBC Mundo, 21/4/2004  /  El País, 30/4/2004'],
     ['Tras la ley migratoria de 1996, Estados Unidos deportó a decenas de miles de dominicanos, muchos por delitos menores de drogas. Aquí se les culpó del crimen, aunque ningún estudio probó esa relación.',
      'After the 1996 immigration law, the United States deported tens of thousands of Dominicans, many for minor drug offenses. At home they were blamed for crime, though no study proved the link.','NYU Law · Deportado, dominicano y humano']],
  27:[['Los sobornos de Odebrecht no salieron a la luz por una investigación dominicana, sino por un acuerdo judicial en Nueva York. Un mes después nació la Marcha Verde.',
      'Odebrecht’s bribes did not come to light through a Dominican investigation, but through a plea agreement in New York. A month later the Green March was born.','DOJ · Odebrecht, 21/12/2016  /  R. Pérez Peña'],
     ['En 2019, el Tesoro de Estados Unidos señaló a César Emilio Peralta, «César el Abusador», como gran narcotraficante. En 2018 ya había sancionado por corrupción al senador Félix Bautista.',
      'In 2019, the US Treasury named César Emilio Peralta, “César el Abusador”, a major drug trafficker. In 2018 it had already sanctioned Senator Félix Bautista for corruption.','OFAC, 20/8/2019  /  Departamento de Estado, 12/6/2018'],
     ['Desde 2000, Estados Unidos ha retirado visas a jueces, fiscales, legisladores y militares dominicanos. No es una condena, pero en la política local pesa como si lo fuera.',
      'Since 2000, the United States has revoked the visas of Dominican judges, prosecutors, legislators and officers. It is not a conviction, but in local politics it weighs like one.','Acento, 23/3/2021','lectura']],
  28:[['En 2021 detuvieron en Miami a Miguel Gutiérrez, diputado del partido de gobierno. Admitió haber enviado cocaína entre 2014 y 2020 y fue el primer legislador dominicano condenado por narcotráfico.',
      'In 2021, Miguel Gutiérrez, a deputy from the governing party, was arrested in Miami. He admitted shipping cocaine from 2014 to 2020 and became the first Dominican legislator convicted of drug trafficking.','Diario Libre, 8/4/2024'],
     ['En febrero de 2025, el secretario de Estado Marco Rubio visitó Santo Domingo. Elogió al país como el segundo del hemisferio en extradiciones y firmó la presencia de un agente fronterizo de EE. UU. junto a la Policía.',
      'In February 2025, Secretary of State Marco Rubio visited Santo Domingo. He praised the country as second in the hemisphere for extraditions and signed for a US border agent to work alongside the police.','Departamento de Estado, 6/2/2025'],
     ['El Gobierno presentó el acuerdo de 2025 como técnico, limitado y temporal. La Cancillería declaró confidenciales los documentos de esa negociación.',
      'The government presented the 2025 agreement as technical, limited and temporary. The Foreign Ministry declared the negotiation documents confidential.','AP, 26/11/2025  /  Info TDN, 13/5/2026']],
  29:[['Queda una pregunta: ¿qué pasa con una promesa cuando se apagan las cámaras?',
      'One question remains: what happens to a promise when the cameras go off?',null,'ficcion'],
     ['Pan y circo: los romanos ya conocían la fórmula. Una pantalla encendida no siempre deja ver lo que pasa afuera.',
      'Bread and circuses: the Romans already knew the formula. A screen that is switched on does not always let you see what happens outside.','Juvenal · Sátira X','lectura'],
     null]
};
// Neighbors who would otherwise repeat the protagonist's opening.
const neighbors={
  8:['Cuidado con el mayoral. Si alguien pregunta, solo estamos remendando.','Watch out for the overseer. If anyone asks, we’re just mending clothes.'],
  9:['Llévate la llave. Aunque quemen la casa, que alguien recuerde dónde estaba.','Take the key. Even if they burn the house, someone should remember where it stood.'],
  10:['Los barcos franceses ya no se esconden. Fondean donde antes solo pescábamos.','The French ships don’t hide anymore. They anchor where we used to fish.'],
  12:['En el puerto dicen una cosa y en el campo otra. Pregunta a quien trabaja la tierra.','They say one thing at the port and another in the fields. Ask the people who work the land.'],
  13:['Tres banderas en mi vida y ni un camino nuevo. A ver qué sello piden hoy.','Three flags in my lifetime and not one new road. Let’s see which stamp they want today.'],
  15:['Yo tenía doce años cuando lo leyeron en la plaza. Siéntate, que te lo cuento.','I was twelve when they read it in the square. Sit down, I’ll tell you.','abuela'],
  16:['Duarte está en el exilio, pero sus ideas no. Esta noche se reparten las copias.','Duarte is in exile, but his ideas aren’t. The copies go out tonight.'],
  20:['Dicen que la reunión se suspende. Yo digo que se muda.','They say the meeting is off. I say it’s moving.'],
  23:['En el dispensario del barrio faltan vendas y suero. Si lo dices por radio, llegan.','The neighborhood clinic is short on bandages and saline. Say it on the radio and they’ll come.'],
  25:['Yo fui testigo en esa mesa. Lo que firmé no es lo que dice el acta de arriba.','I was a witness at that table. What I signed isn’t what the other tally says.'],
  26:['Los de la lancha llevaban chalecos de la DNCD. Entonces, ¿a quién se lo cuento?','The men from the boat wore DNCD vests. So who am I supposed to tell?'],
  27:['Vine con mi pañuelo verde. ¿Y tú qué trajiste, papeles o consignas?','I brought my green scarf. What did you bring, papers or slogans?'],
  28:['¡Mira esto! Ya lo reenvié a todo el mundo. ¿Por qué pones esa cara?','Look at this! I’ve already forwarded it to everyone. Why that face?'],
  29:['¡Ya empieza el show! Siéntate, que hoy regalan neveras.','The show’s starting! Sit down, they’re giving away fridges today.']
};
const num=z=>String(z-4).padStart(2,'0');
for(let z=6;z<30;z++){
  const story=stories[z-5],who=eraCast[z],c='c'+num(z);
  line(c+'.inicio',who,P.character,'CHAPTER_STARTED',...story.opening,{zone:z});
  const [es,en,kind]=neighbors[z]||[...dialogue(z),null];
  const neighbor=kind?{who:kind,voice:kind}:neighborOf(z);
  line(c+'.vecino',neighbor.who,P.character,'HISTORICAL_CHARACTER_MET',es,en,{zone:z,voice:neighbor.voice});
  const [find,pause,end]=chapters[z];
  memoria(c+'.hallazgo',P.discovery,'HISTORICAL_ARTIFACT_FOUND',find[0],find[1],{zone:z,src:find[2]||undefined,kind:find[3]||'hecho'});
  memoria(c+'.descanso',P.optional,'SAFE_ZONE_ENTERED',pause[0],pause[1],{zone:z,src:pause[2]||undefined,kind:pause[3]||'hecho'});
  line(c+'.relevo',who,P.cinematic,'CHAPTER_COMPLETED',...story.bridge,{zone:z});
  if(end)memoria(c+'.cierre',P.cinematic,'CHAPTER_COMPLETED',end[0],end[1],{zone:z,src:end[2]||undefined,kind:end[3]||'hecho'});
}
// Hemp (Cannabis sativa) came with the Spanish ships. One short note in each
// chapter where De Cannabis Antillarum (2026) documents it on this island,
// placed off the main beats. Checked as claims H01–H10 in HISTORICAL_CLAIMS.json.
const hemp=(id,zone,at,es,en,src)=>here(id,zone,at,P.environment,es,en,{src,review:'cotejado'});
hemp('c02.tributo.canamo',6,[62,74],
  'En Jaragua, Bartolomé Colón pidió tributo a Bohechío y Anacaona. Pagaron en algodón, casabe y cáñamo, y mandaron sembrarlos en abundancia.',
  'In Jaragua, Bartolomé Colón demanded tribute from Bohechío and Anacaona. They paid in cotton, cassava bread and hemp, and ordered them planted in abundance.',
  'Pedro Mártir · Décadas  /  J. G. García · Historia de Santo Domingo');
hemp('c02.canamo',6,[138,158],
  'Las jarcias y la estopa de esos barcos eran de cáñamo, una planta traída de Europa. En La Isabela, desde 1494, ya se reparaban naves con esa fibra.',
  'The rigging and oakum of those ships were hemp, a plant brought from Europe. At La Isabela, from 1494, ships were already being repaired with that fiber.',
  'Memorial de Arévalo, 1494 (AGI)  /  Bueno Jiménez (2024)');
hemp('c03.hospital.canamo',7,[52,62],
  'En 1503 abrió en Santo Domingo San Nicolás de Bari, el primer hospital de América. En su botica, la semilla y el aceite de cáñamo eran remedios de uso común.',
  'In 1503, Santo Domingo opened San Nicolás de Bari, the first hospital in the Americas. Its apothecary used hemp seed and hemp oil as common remedies.',
  'Cedulario de Ovando  /  De Cannabis Antillarum, cap. 3');
hemp('c03.canamo',7,[104,116],
  'En 1520 llegaron a Santo Domingo familias de labradores con semillas de cáñamo. La Corona quería sogas, jarcias y velas hechas en la isla.',
  'In 1520, farming families reached Santo Domingo with hemp seed to plant. The Crown wanted rope, rigging and sails made on the island.',
  'Real Cédula, 30/6/1519 (AGI)  /  Del Río Moreno (2012)');
hemp('c04.canamo',8,[106,118],
  'En 1545, una ley de Carlos V mandó sembrar lino y cáñamo en todas las Indias. Los gobernadores debían procurar que se hilaran y tejieran allí.',
  'In 1545, a law of Charles V ordered flax and hemp sown across the Indies. Governors were to see that they were spun and woven there.',
  'Recopilación de Leyes de Indias, lib. IV, tít. XVIII, ley XX');
hemp('c07.canamo',11,[102,114],
  'En 1788, un informe colonial dijo que el cáñamo de esta isla se daba con gran fertilidad. Mejor, decía, «que en parte ninguna de la Europa».',
  'In 1788, a colonial report said hemp grew on this island with great fertility. Better, it said, than anywhere in Europe.',
  'Informe de 1788 · Boletín del AGN (1938)');
hemp('c12.canamo',16,[100,112],
  'En 1845, un agente británico recomendó a su gobierno el cáñamo dominicano. Lo llamó de «superiorísima calidad»: solo faltaba gente para cultivarlo.',
  'In 1845, a British agent recommended Dominican hemp to his government. He called it of the most superior quality: only people to grow it were lacking.',
  'T. S. Heneken · carta de 1845');
hemp('c13.canamo',17,[132,144],
  'En el Cibao, el andullo de tabaco se amarraba con cáñamo. Aún se le dice cáñamo a cualquier cordel: la palabra llegó con los barcos de 1492.',
  'In the Cibao, tobacco andullos were bound with hemp cord. Any string is still called cáñamo there: the word arrived with the ships of 1492.',
  'Tejeda Ortiz · El Carnaval Dominicano (2008)  /  De Cannabis Antillarum (2026)');
hemp('c14.canamo',18,[108,120],
  'El arancel de 1883 tenía partidas propias para cables, jarcias y cáñamo en rama. Seguirían en los aranceles dominicanos de 1920 y de 1960.',
  'The 1883 tariff had its own entries for cables, rigging and raw hemp. They remained in the Dominican tariffs of 1920 and 1960.',
  'Ley sobre Aranceles de 1883, párr. 280 y 464  /  aranceles de 1920 y 1960');
hemp('c21.canamo',25,[114,126],
  'En 1988, la Ley 50-88 llamó marihuana a todas las partes de la planta de cáñamo. Pero dejó fuera la fibra de los tallos maduros y el aceite de la semilla.',
  'In 1988, Law 50-88 defined every part of the hemp plant as marijuana. But it left out fiber from mature stalks and oil from the seed.',
  'Ley 50-88 (1988), acápite XXIX');
memoria('c02.balanza',P.story,'BOSS_ENCOUNTER_STARTED',
  'El tributo no se pagaba una sola vez: cada tres meses había que volver a llenar la medida.',
  'Tribute was not paid just once: every three months the measure had to be filled again.',{zone:6,boss:true,src:'Cassá · pp. 21–25'});
memoria('c02.sellos',P.discovery,'BOSS_DEFEATED',
  'La carga del tributo duró años y empujó a muchas familias hacia los montes.',
  'The burden of tribute lasted years and drove many families into the hills.',{zone:6,kind:'lectura'});

// Closing guardians are symbolic roles. The narrator gives the documented
// history the first time each role appears, and reflects once per role after
// its first defeat.
const roles={
  tribute:['El tributo que cobra está en las crónicas.','The tribute he takes is in the chronicles.'],
  overseer:['En los ingenios hubo muchos mayorales como él, encargados de imponer el trabajo por la fuerza.','The mills had many overseers like him, hired to impose the work by force.'],
  customs:['Los permisos y sellos que cambiaban con cada gobierno existieron.','The permits and stamps that changed with every government existed.'],
  rider:['Las montoneras, tropas armadas al servicio de un caudillo, marcaron décadas de la vida del país.','The montoneras, armed bands serving a strongman, marked decades of the country’s life.'],
  patrol:['La vigilancia y los toques de queda de esta época están documentados.','The surveillance and curfews of this period are documented.'],
  agent:['Las redes de informantes del régimen existieron y destruyeron muchas vidas.','The regime’s informer networks existed and destroyed many lives.'],
  broker:['El intercambio de votos por favores tiene nombre: clientelismo.','Trading votes for favors has a name: patronage.'],
  streamer:['El influencer es sátira. El negocio de vender atención existe.','The influencer is satire. The business of selling attention exists.']
};
const firstOf={};
for(let z=7;z<=28;z++)firstOf[leadRole(z)]??=z;
for(const [role,[es,en]] of Object.entries(roles))
  memoria('guardian.'+role,P.story,'BOSS_ENCOUNTER_STARTED',es,en,{role,zone:firstOf[role],kind:'lectura',boss:true});
const after={
  tribute:['Caía un cobrador y llegaba otro. El sistema se fue desgastando con las familias que se refugiaron en el monte y resistieron.','One collector fell and another came. The system wore down as families took refuge in the hills and resisted.'],
  overseer:['Con otro mayoral, el ingenio siguió moliendo. A la colonia la fueron cambiando quienes huían al monte y resistían.','With another overseer, the mill kept grinding. The colony was changed, little by little, by those who fled to the hills and resisted.'],
  customs:['La frontera seguía en su sitio, con gente viviendo a ambos lados.','The border stayed where it was, with people living on both sides.'],
  rider:['Cada pleito entre caudillos dejaba campos sin sembrar, y a los pueblos les tocaba volver a empezar.','Every feud between strongmen left fields unplanted, and the towns had to start over.'],
  patrol:['Ninguna patrulla podía vigilar todos los caminos. Las cartas siguieron llegando.','No patrol could watch every road. The letters kept arriving.'],
  agent:['Los calieses contaban con que cada persona se sintiera sola. Una red de vecinos de confianza les cerraba el paso.','The informers counted on each person feeling alone. A network of trusted neighbors shut them out.'],
  broker:['Repetir una promesa no termina una obra. Alguien tiene que contar, comparar y preguntar.','Repeating a promise does not finish a building. Someone has to count, compare and ask.'],
  streamer:['Apagar la pantalla no levanta el hospital. Da un minuto para pensar en él.','Switching off the screen does not build the hospital. It gives you a minute to think about it.']
};
for(const [role,[es,en]] of Object.entries(after))
  memoria('guardian.despues.'+role,P.discovery,'BOSS_DEFEATED',es,en,{role,zone:firstOf[role],kind:'lectura'});

// ---------------------------------------------------------------- Chapter II
// The four cards that open 1492. paisaje.js draws them; antes.js plays one
// clip per card.
const coastSrc='Cassá · pp. 21–25  /  Florida Museum';
memoria('c02.costa.0',P.cinematic,'CHAPTER_INTRO',
  'En diciembre de 1492, la expedición de Colón llegó a una isla habitada por comunidades indígenas.',
  'In December 1492, Columbus’s expedition reached an island inhabited by Indigenous communities.',{zone:6,src:coastSrc});
memoria('c02.costa.1',P.cinematic,'CHAPTER_INTRO',
  'Tras el naufragio de la Santa María, vecinos taínos ayudaron a rescatar la carga. Los españoles establecieron La Navidad.',
  'After the Santa María ran aground, Taíno neighbors helped salvage its cargo. The Spanish established La Navidad.',{zone:6,src:coastSrc});
memoria('c02.costa.2',P.cinematic,'CHAPTER_INTRO',
  'En el segundo viaje llegaron colonos, artesanos y religiosos. Más al este, en la costa norte, se fundó La Isabela.',
  'The second voyage brought settlers, artisans and clergy. Farther east on the north coast, La Isabela was founded.',{zone:6,src:coastSrc});
line('c02.costa.3','Yaí',P.cinematic,'CHAPTER_INTRO',
  'Tengo que avisar a las familias. Por las lomas puedo recoger ámbar. Por la bahía puedo llevar comida.',
  'I have to warn the families. I can gather amber in the hills or carry food across the bay.',{zone:6});
export const coastCards=['c02.costa.0','c02.costa.1','c02.costa.2','c02.costa.3'];

// ---------------------------------------------------------------- Ending
memoria('final.preguntas',P.cinematic,'CAMPAIGN_COMPLETED',
  'En 2026, el hospital de Mar sigue en planos. En el barrio todavía hay quien pregunta por él.',
  'In 2026, Mar’s hospital is still on paper. In the neighborhood, people still ask about it.',{zone:29,kind:'lectura'});
memoria('final.memoria',P.cinematic,'CAMPAIGN_COMPLETED','Esta tierra tiene memoria.','This land remembers.',{zone:29,kind:'lectura'});

export const script=lines;
export const byId=new Map(lines.map(l=>[l.id,l]));
export const linesFor=zone=>lines.filter(l=>l.zone===zone);
export const words=(l,lang)=>lang?l.en:l.es;

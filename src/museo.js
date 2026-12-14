// A discovery records a study of a piece, never ownership of the original.
// First 30 IDs are the legacy archive bits. IDs 30–54 are one per chapter.
const loc=id=>'https://www.loc.gov/item/'+id+'/';
const met=id=>'https://www.metmuseum.org/art/collection/search/'+id;
const num=id=>'https://en.numista.com/'+id;
const tile='https://tile.loc.gov/storage-services/';
const treaty=p=>tile+'service/ll/lltreaties/lltreaties-ustbv007/lltreaties-ustbv007.pdf#page='+p;
const gaz=d=>tile+'service/ll/llflg/do/'+d.match(/../g).join('/')+'/do'+d+'/do'+d+'.pdf';
const agn=(id,ref,code='OP003')=>'https://colecciones.agn.gob.do/opac/ficha.php?codopac='+code+'&idpag='+id+'&informatico='+ref;
const col='https://loc.gov/exhibits/treasures/tr00.html#';
const maps='https://www.loc.gov/exhibits/exploring-the-early-americas/interactives/waldseemuller-maps/';
const agi='https://pares.mcu.es/ParesBusquedas20/catalogo/description/13336276/imprimir';
const folk=id=>'https://folkways-media.si.edu/docs/folkways/artwork/'+id+'.pdf';
const music='https://ich.unesco.org/en/RL/music-and-dance-of-the-merengue-in-the-dominican-republic-01162';
const office='https://presidencia.gob.do/noticias/';
const pieces=[];
function add(es,en,date,place,source,url,body,english){
  const id=pieces.length;
  pieces.push({id,title:[es,en],date,place,source,url,body:[body,english],zone:id<30?id:id===30?0:id-25});
}
function taino(es,en,date,n,body,english){
  add(es,en,date,'Taíno · RD','The Met · '+n,met(n),body,english);
}
taino('Hacha de piedra','Stone axe','X–XV',313385,
 'Mira la cara tallada sobre el filo. El escultor reunió una herramienta y una figura humana en la misma piedra.',
 'Look above the blade. The sculptor joined a tool and a human figure in one stone.');
taino('Aro de piedra','Stone yoke','XIII–XV',314814,
 'Su forma recuerda un cinturón. Se han relacionado estos aros con el juego de pelota, aunque su uso exacto sigue en debate.',
 'It looks like a belt. Stone rings have been linked to the ball game, but their exact use is still debated.');
taino('Cuchara con cabeza de lagarto','Lizard-head spoon','XIII–XV',317828,
 'Un pequeño reptil asoma en la curva del hueso. El tallista aprovechó la forma del material para dar cuerpo al animal.',
 'A tiny reptile peeks out of the curve of the bone. The carver made its shape part of the animal.');
taino('Trigonolito con rostro','Three-pointed stone with face','XIII–XV',314309,
 'Busca el rostro bajo la punta. Piedras de tres puntas se asocian con los cemíes y el cultivo. El registro respeta su carácter sagrado.',
 'Look under the point for a face. Three-pointed stones are associated with zemís and cultivation. This record honors their sacred character.');
taino('Cuenco de cerámica','Ceramic bowl','XIII–XV',316831,
 'El borde se eleva hasta formar una cabeza. Antes de cocer el barro, alguien convirtió la pared del recipiente en una figura.',
 'The rim rises into a head. Before firing the clay, a potter shaped the wall of the vessel into a figure.');
taino('Guaíza de hueso','Bone pendant mask','XIII–XV',317825,
 'El rostro cabe en un colgante. Esta pequeña máscara permite imaginar cómo el cuerpo servía de soporte para imágenes de gran valor social.',
 'A face fits on a pendant. This small mask invites us to picture the body as a place to display images of social importance.');
add('Epistola de insulis','Epistola de insulis','1493','Roma','Library of Congress · obj35',col+'obj35',
 'La versión latina de la carta de Colón circuló por Europa. Contaba el viaje desde la perspectiva del expedicionario y buscaba apoyo para volver.',
 'The Latin edition of Columbus’s letter traveled through Europe. It told his side of the voyage and sought support for a return trip.');
add('Universalis cosmographia','Universalis cosmographia','1507','Saint-Dié','Library of Congress · Waldseemüller',maps+'worldmap1507/index.html',
 'Waldseemüller imprimió América en este mapamundi. Compara el nombre europeo con los nombres que ya daban a las islas sus habitantes.',
 'Waldseemüller printed America on this world map. Compare that European name with those islanders already used.');
add('Cuatro maravedís de Juana y Carlos','Four maravedís of Joanna and Charles','1542–1556','Santo Domingo','Numista · 26292',num(26292),
 'La ceca local acuñó esta moneda de bronce. En 1577 se resellaron ejemplares con una llave para reducir su valor a la mitad.',
 'The local mint struck this bronze coin. In 1577 some were stamped with a key to halve their value.');
add('Autos y testimonios de Osorio','Osorio’s reports and testimony','1606','Santo Domingo','AGI · Santo Domingo 83, N.22',agi,
 'Osorio informó al Consejo de Indias sobre la isla. Este expediente conserva la mirada de la autoridad que ordenó los traslados.',
 'Osorio reported to the Council of the Indies. This file preserves the view of the authority that ordered the removals.');
add('Isole Antili','Isole Antili','c. 1690','Venezia','Library of Congress · 95684858',loc(95684858),
 'Coronelli dibujó Cuba y La Española en una misma hoja. El mar entre ellas era un camino para quienes comerciaban entre puertos.',
 'Coronelli put Cuba and Hispaniola on one sheet. The water between them was a route for people trading across ports.');
add('Carte de Saint-Domingue','Map of Saint-Domingue','1780','Paris','Library of Congress · 73695996',loc(73695996),
 'El mapa de Des Longchamps incluye planos del Cabo y de Santo Domingo. Una misma isla tenía dos centros coloniales en costas distintas.',
 'Des Longchamps included views of Le Cap and Santo Domingo. One island had two colonial centers on different coasts.');
add('Proclamation au nom de la République','Proclamation in the name of the Republic','1793','Saint-Domingue','Library of Congress · 2021670755',loc(2021670755),
 'Polverel y Sonthonax firmaron este impreso en plena revolución. Su lenguaje oficial revela cómo Francia intentaba mantener su autoridad.',
 'Polverel and Sonthonax issued this print during the revolution. Its official language shows France trying to hold on to authority.');
add('Cuarto de real de Fernando VII','Quarter real of Ferdinand VII','1813','Santo Domingo','Numista · 149202',num(149202),
 'Las letras S y D señalan la ceca. El pequeño valor servía para pagos cotidianos durante el regreso del dominio español.',
 'The letters S and D identify the mint. This small denomination served everyday payments during the return of Spanish rule.');
add('Acta Constitutiva de 1821','Constituent Act of 1821','1821','Santo Domingo','Tribunal Constitucional · Azua','https://www.tribunalconstitucional.gov.do/sala-de-prensa/noticias/magistrados-tc-se-presentan-en-azua-juez-d%C3%ADaz-filpo-dicta-conferencia-y-resalta-papel-de-azuanos-en-las-luchas-libertarias/',
 'El texto dio forma al gobierno provisional de Núñez de Cáceres. La ruptura con España abrió la pregunta de quiénes serían ciudadanos.',
 'The act framed the provisional government of Núñez de Cáceres. Breaking from Spain raised the question of who would be a citizen.');
add('50 centimes de Boyer','Boyer 50 centimes','1827–1833','Haïti','Numista · 26480',num(26480),
 'El perfil de Boyer ocupa una cara y las armas de Haití la otra. La moneda llevó símbolos del gobierno a los intercambios diarios.',
 'Boyer’s profile fills one side and Haiti’s arms the other. Coins brought government symbols into everyday exchanges.');
add('Cuartillo dominicano','Dominican quarter real','1844–1848','Rep. Dominicana','Numista · 10260',num(10260),
 'La primera moneda de la República llevaba una fracción de real. Un nombre político nuevo convivía con una unidad de cuenta antigua.',
 'The first coin of the Republic bore a fraction of a real. A new political name coexisted with an old unit of account.');
add('Acta del Gobierno Restaurador','Restoration government declaration','14 IX 1863','Santiago','AGN · 00042867PI',agn('0006569215','00042867PI'),
 'En Santiago se expusieron los motivos para restablecer la República. El archivo conserva una transcripción del acta.',
 'In Santiago, the authors set out reasons for restoring the Republic. The archive holds a transcription of the declaration.');
add('Convención de aduanas','Customs convention','1907','Santo Domingo','Library of Congress · Tratados VII, 196',treaty(210),
 'El acuerdo con Estados Unidos puso la recaudación aduanera en manos de un receptor designado desde Washington. Allí se pagaba deuda.',
 'The agreement put customs collection in the hands of a receiver appointed from Washington. Revenue went toward debt payments.');
add('Sombrero de ala con cinta','Brimmed hat with band','ca. 1920','Puerto Plata','Library of Congress · ANRC 10888','https://www.loc.gov/resource/anrc.10888/',
 'En la postal de una gira campestre, el jinete lleva cinta oscura y ala clara. La moda también viajaba en postales. El material se desconoce.',
 'On a country outing postcard, the rider wears a dark band and light brim. Fashion traveled by postcard too. The material is unknown.');
add('Convención del 27 de diciembre','Convention of December 27','1924','Washington','Library of Congress · Tratados VII, 220',treaty(234),
 'Después de la salida de las tropas, otra convención mantuvo el control estadounidense sobre la recaudación de aduanas.',
 'After troops left, a new convention kept customs collection under US control.');
add('Resolución 4242','Resolution 4242','1955','Ciudad Trujillo','Gaceta Oficial · 7885',gaz('1709195500'),
 'La Cámara aprobó una resolución sobre la donación de un solar municipal al Partido Dominicano. El papel deja ver el vínculo entre partido y Estado.',
 'The Chamber approved a resolution about a municipal land gift to the Dominican Party. The paper reveals ties between party and state.');
add('Mecedora dominicana de caoba','Dominican mahogany rocker','1962','RD → Washington','Library of Congress · 2001695114',loc(2001695114),
 'Una fotografía muestra a Kennedy examinando esta mecedora regalada por la República Dominicana. Un mueble también podía hacer diplomacia.',
 'A photograph shows Kennedy examining this gift from the Dominican Republic. A piece of furniture could do diplomatic work.');
add('Acta de Reconciliación Dominicana','Dominican Reconciliation Act','1965','Santo Domingo','Gaceta Oficial · 4 IX 1965',gaz('0409196500')+'#page=3',
 'El acuerdo reconoce al gobierno provisional de García Godoy. Lee cómo se intentó poner fin a la guerra sin borrar sus divisiones.',
 'The agreement recognized the provisional government of García Godoy. Read how the sides tried to end the war despite their divisions.');
add('The Island of Quisqueya','The Island of Quisqueya','1976','RD · Samaná','Smithsonian Folkways · FE 4281',folk('FW04281'),
 'En este disco conviven una novena grabada en Samaná y varios merengues. La colección permite oír tanto el encuentro religioso como el baile.',
 'A novena recorded in Samaná shares this record with merengues. The collection lets listeners hear both worship and dance.');
add('Ley 16-94','Law 16-94','1994','Santo Domingo','Gaceta Oficial · 9889',gaz('15081994'),
 'En la crisis electoral, la ley declaró necesaria la reforma de varios artículos. Dar ese paso todavía dejaba por decidir su redacción.',
 'Amid the election crisis, the law called for constitutional changes. The new wording still had to be decided.');
add('Acordeón de La India Canela','La India Canela’s accordion','2008','Cibao · RD','Smithsonian Folkways · SFW 40547',folk('SFW40547')+'#page=8',
 'Sigue las hileras de botones en la foto del disco. Al abrir y cerrar el fuelle, La India Canela lleva la melodía del merengue típico.',
 'Follow the rows of buttons in the album photograph. Opening and closing the bellows, La India Canela leads the melody of merengue típico.');
add('Tambora del merengue','Merengue tambora','2016','Rep. Dominicana','UNESCO · 01162',music,
 'Una mano y un palito producen acentos distintos en los dos parches. La fecha corresponde a la inscripción del merengue en la UNESCO.',
 'A hand and a stick make different accents on the two heads. The date marks UNESCO recognition of merengue.');
add('Pasaporte electrónico de prueba','Electronic passport sample','2025','Rep. Dominicana','Presidencia · 17 IX 2025',office+'llegan-al-pais-primeros-ejemplares-del-pasaporte-electronico',
 'Los primeros ejemplares llegaron para pruebas. La libreta azul marca el paso de una identificación impresa a otra que también guarda datos en un chip.',
 'The first samples arrived for testing. The blue booklet marks a shift from printed identification to a document that also stores data on a chip.');
add('Presupuesto Ciudadano','Citizens’ Budget','2026','Rep. Dominicana','DIGEPRES · 2026, p. 16','https://www.digepres.gob.do/presupuesto-ciudadano/wp-content/uploads/2026/11/Presupuesto-Ciudadano-version-ley-feb5_compressed.pdf#page=16',
 'Busca los programas de salud con fondos protegidos. Una partida indica dinero previsto. Para saber si se gastó hay que revisar la ejecución.',
 'Look for health programs with protected funding. An allocation shows planned spending. To check actual spending, look at execution reports.');

// Pair each room with a second perspective, reachable on a side route.
taino('Figura colgante','Pendant figure','XIII–XV',317827,
 'La piedra muestra una figura completa. Compara su silueta con la guaíza de hueso. Ambos adornos ponían un rostro en movimiento.',
 'The stone shows a whole figure. Compare its outline with the bone mask. Both ornaments set a face in motion.');
add('Libro de los privilegios','Book of Privileges','1502','Sevilla','Library of Congress · obj34',col+'obj34',
 'Colón reunió copias autorizadas de sus privilegios. Frente al relato del viaje, este códice muestra lo que esperaba conservar para su familia.',
 'Columbus gathered certified copies of his privileges. Alongside the voyage account, this codex shows what he wanted to retain for his family.');
add('Carta marina','Carta marina','1516','Europa','Library of Congress · Waldseemüller',maps+'cartamarina1516/index.html',
 'El mismo cartógrafo volvió a trazar el mundo. Esta vez prescindió del nombre América. Los mapas también cambian de opinión.',
 'The same mapmaker drew the world again. This time he left out the name America. Even maps can change their minds.');
add('S. Domingo de Boazio','Boazio’s S. Domingo','1588–1589','Santo Domingo · vista','Library of Congress · Drake, hoja 4','https://www.loc.gov/resource/g3291sm.grb00002/?sp=4',
 'Esta vista representa el ataque de Drake de 1586. La perspectiva desde el mar ayuda a entender por qué importaba el acceso al puerto.',
 'This view depicts Drake’s 1586 attack. Looking from the sea helps explain why access to the port mattered.');
add('Carta del licenciado Manso','Letter from Licenciado Manso','23 VII 1606','La Española · AGI','AGI · Santo Domingo 83, N.22, anexo',agi,
 'La carta viajó en el expediente de Osorio. Comparar fechas permite separar los hechos, los informes locales y su envío al Consejo.',
 'The letter traveled with Osorio’s papers. Comparing dates separates events, local reports and dispatch to the Council.');
add('De Americaensche zee-roovers','De Americaensche zee-roovers','1678','Amsterdam','Library of Congress · 02017955',loc('02017955'),
 'Exquemelin narró la vida de los bucaneros del Caribe. El éxito editorial de estas historias llevó las disputas de la isla a lectores de Europa.',
 'Exquemelin described the lives of Caribbean buccaneers. Printed accounts brought the island’s disputes to European readers.');
add('A Map of the Island of Hispaniola','A Map of the Island of Hispaniola','1758','London','Library of Congress · 2010593343',loc(2010593343),
 'Un mapa londinense ofrece dos nombres para la isla. Compáralos con el título francés de 1780. ¿Qué lectores imaginaba cada editor?',
 'A London map gives the island two names. Compare them with the French title of 1780. Whom did each publisher expect to reach?');
add('Lois de la colonie française','Laws of the French colony','1801','Saint-Domingue','Library of Congress · 2021666967',loc(2021666967),
 'Este volumen reúne diecinueve leyes de Toussaint Louverture. Dividir el territorio y organizar su gobierno también fue parte de la revolución.',
 'This volume collects nineteen laws of Toussaint Louverture. Dividing territory and organizing government were part of the revolution too.');
add('Décision du Roi','Decision of the King','1813','Cap-Henry · Haïti','Library of Congress · 2009666410',loc(2009666410),
 'El reino de Henri Christophe buscó favorecer el comercio exterior. Compara la autoridad que encabeza el pliego con la de la moneda de Santo Domingo.',
 'Henri Christophe’s kingdom sought to encourage foreign trade. Compare the authority heading the sheet with that on the Santo Domingo coin.');
add('Comunicación sobre escasez de sal','Notice of a salt shortage','16 I 1821','Santo Domingo · AGN','AGN · 00020942SR, 14A-105',agn('0029365103','00020942SR'),
 'Meses antes del cambio de gobierno, la sal ya preocupaba a los funcionarios. Conservar alimentos dependía de conseguir suministros cotidianos.',
 'Months before the change of government, salt already concerned officials. Preserving food depended on everyday supplies.');
add('Loi sur l’organisation judiciaire','Law on judicial organization','1835','Port-au-Prince','Library of Congress · 2009666433',loc(2009666433),
 'Libertad e igualdad encabezan el impreso. La ley organizó los tribunales durante el gobierno de Boyer. ¿Quién podía acudir a ellos?',
 'Liberty and equality head the print. The law organized courts under Boyer. Who could actually reach them?');
add('Constitución de San Cristóbal','San Cristóbal Constitution','1844','San Cristóbal','Consultoría Jurídica · 1844','https://www.consultoria.gov.do/Documents/GetDocument?reference=5069eab1-6b65-4ce3-a312-7aad8022c032',
 'La primera constitución organizó los poderes de la República. El artículo 210 dio al presidente facultades extraordinarias en tiempo de guerra.',
 'The first constitution organized the powers of the Republic. Article 210 gave the president extraordinary wartime powers.');
add('Circular del Gobierno Provisorio','Provisional government circular','1864','Rep. Dominicana','AGN · 00042855PI',agn('2351521550','00042855PI','OPPUB'),
 'La circular dirigida a la ciudadanía habla de la amenaza sobre Santiago. El archivo transmite su texto por medio de una transcripción.',
 'Addressed to the public, the circular discusses the threat to Santiago. A transcription at the archive preserves its text.');
add('Santo Domingo, Past and Present','Santo Domingo, Past and Present','1873','New York','Library of Congress · 02012418',loc('02012418'),
 'Samuel Hazard ilustró lugares y costumbres. Era partidario de la anexión a Estados Unidos. Conviene mirar sus imágenes teniendo presente esa postura.',
 'Samuel Hazard illustrated places and customs. He favored US annexation. Keep that position in mind when reading his images.');
add('Convenio de evacuación','Evacuation convention','12 VI 1924','Santo Domingo','Library of Congress · Tratados VII, 206',treaty(220),
 'El convenio abordó qué ocurriría con las órdenes de la ocupación. La retirada dejó decisiones administrativas que sobrevivieron a las tropas.',
 'The convention addressed orders issued during occupation. Some administrative decisions survived the troops’ departure.');
add('Tratado de fronteras','Boundary treaty','21 I 1929','Santo Domingo','Bulletin des lois · Haïti, p. 31',tile+'public/gdcmassbookdig/bulletindesloise15hait/bulletindesloise15hait.pdf#page=37',
 'Los dos gobiernos acordaron un trazado fronterizo. El boletín haitiano permite leer cómo se ratificó al otro lado de la frontera.',
 'The two governments agreed on a boundary. The Haitian bulletin shows how it was ratified on the other side.');
add('Diez centavos de plata','Silver ten centavos','1937–1961','Rep. Dominicana','Numista · 5337',num(5337),
 'La figura de Libertad aparece de perfil en la moneda. ¿Cómo se leía esa palabra en la vida cotidiana bajo la dictadura?',
 'Liberty appears in profile on the coin. What could that word mean in everyday life under dictatorship?');
add('Peso del Centenario de la Restauración','Restoration centennial peso','1963','Rep. Dominicana','Numista · 17079',num(17079),
 'El escudo y las fechas 1863 y 1963 convierten una moneda en conmemoración. Un siglo después, el Estado volvía a contar la Restauración.',
 'The arms and dates 1863 and 1963 turn a coin into a memorial. A century later the state retold the Restoration.');
add('Acto Institucional','Institutional Act','1965','Santo Domingo','Gaceta Oficial · 4 IX 1965, p. 9',gaz('0409196500')+'#page=9',
 'Junto al acuerdo de paz se publicó este marco provisional. Fijó reglas para gobernar hasta que se celebraran elecciones.',
 'This interim framework was printed with the peace agreement. It set rules for governing until elections could be held.');
add('Relación general de las elecciones','General election returns','1970','Santo Domingo','Gaceta Oficial · 9192',gaz('2207197000')+'#page=3',
 'La Junta publicó los votos por candidatura y los nombres de los elegidos. Las cifras registran el resultado. No explican solas las condiciones del voto.',
 'The board published votes by candidacy and the winners’ names. Totals record an outcome but cannot explain voting conditions on their own.');
add('Peso conmemorativo de Colón','Columbus commemorative peso','1992','Rep. Dominicana','Numista · 14467',num(14467),
 'El perfil de Colón conmemora cinco siglos desde el viaje. Compara a quién muestra la moneda con los rostros taínos de la primera sala.',
 'The profile of Columbus marks five centuries since the voyage. Compare whom the coin shows with the Taíno faces in the first room.');
add('Merengue típico from the Dominican Republic','Merengue típico from the Dominican Republic','2008','RD · Smithsonian','Smithsonian Folkways · SFW 40547',folk('SFW40547'),
 'La portada roja destaca el fuelle del acordeón. El álbum de La India Canela llevó al público internacional una tradición musical del Cibao.',
 'The red cover features accordion bellows. La India Canela’s album brought a musical tradition of the Cibao to an international audience.');
add('Güira del merengue','Merengue güira','2016','Rep. Dominicana','UNESCO · 01162',music,
 'El raspador recorre el metal con relieve para sostener el ritmo. La fecha indica el reconocimiento de la tradición, mucho más antigua.',
 'A scraper moves across textured metal to keep time. The date marks recognition of a much older tradition.');
add('Billete de cincuenta pesos','Fifty-peso banknote','2020','Rep. Dominicana','Numista · 369460',num(369460),
 'La fachada de la Catedral de Santo Domingo cabe en una cartera. Mira qué parte de la ciudad se eligió para representar al país.',
 'Santo Domingo Cathedral fits inside a wallet. Notice which part of the city was chosen to represent the country.');
add('Cédula de identidad y electoral','Identity and electoral card','2026','Rep. Dominicana','Presidencia · 26 I 2026',office+'presidente-abinader-y-primera-dama-reciben-la-primera-cedula-de-identidad-y-electoral',
 'La nueva cédula reúne identidad y registro electoral en un documento. La imagen del museo omite nombres, números y datos personales.',
 'The new card combines identification and electoral functions in one document. The museum image omits names, numbers and personal data.');
export const collection=pieces;
export const companionId=z=>z<6?30:z+25;
export const owned=(g,id)=>id<30?!!(g.archive&(1<<id)):!!(g.gallery&(1<<(id-30)));
export const countPieces=g=>pieces.reduce((n,p)=>n+Number(owned(g,p.id)),0);
export const selected=s=>pieces[s.extra?companionId(s.index):s.index];

// Each comparison opens only after both records have been found.
const pairs=[
 ['Dos rostros de piedra','Two faces in stone','Una cara se talló sobre el filo. La otra forma parte de un cuerpo que se podía llevar colgado.','One face sits above a blade. The other belongs to a body that could be worn.'],
 ['Contar el viaje, reclamar privilegios','Telling the story, claiming privileges','La carta buscaba lectores en Europa. El libro conservaba las garantías que Colón quería hacer valer.','The letter sought readers in Europe. The book preserved the rights Columbus hoped to enforce.'],
 ['Un nombre que desaparece','A name disappears','El mapa de 1507 dice América. En 1516 el mismo cartógrafo omitió ese nombre.','The 1507 map says America. In 1516 the same mapmaker left that name out.'],
 ['La ceca y el puerto','The mint and the port','La moneda se acuñó en Santo Domingo. El grabado muestra cómo se veía la ciudad desde el mar.','The coin was struck in Santo Domingo. The engraving shows the city from the sea.'],
 ['Dentro del expediente','Inside the file','La carta de Manso quedó entre los papeles de Osorio. Un expediente puede contener varias voces.','Manso’s letter was filed with Osorio’s papers. A single file can contain many voices.'],
 ['Dos miradas al Caribe','Two views of the Caribbean','El mapa mide la distancia entre islas. El relato de los bucaneros cuenta lo que ocurría al cruzarla.','The map measures distances between islands. The buccaneers’ story describes crossing them.'],
 ['Una isla en dos imprentas','One island in two print shops','En Londres y en París se publicaron mapas de la misma isla. Fíjate en los nombres de los títulos.','London and Paris published maps of the same island. Look at the names in their titles.'],
 ['Quién dicta la ley','Who makes the law','De la proclama de los comisarios franceses a las leyes de Louverture. ¿Quién habla por la colonia?','From the French commissioners’ proclamation to Louverture’s laws, who speaks for the colony?'],
 ['Dos coronas en 1813','Two crowns in 1813','Un rey español figura en la moneda del este. En el norte de Haití, Henri Christophe decide sobre el comercio.','A Spanish king appears on the eastern coin. In northern Haiti, Henri Christophe rules on trade.'],
 ['Dos urgencias de 1821','Two pressing issues in 1821','Primero faltó sal. Meses después cambió el gobierno. El archivo conserva la vida diaria junto a la política.','A salt shortage preceded a change of government. Archives hold daily life alongside politics.'],
 ['Símbolos del gobierno','Signs of government','El perfil de Boyer circulaba de mano en mano mientras los tribunales daban forma a su gobierno.','Boyer’s profile passed from hand to hand as the courts gave shape to his government.'],
 ['Una república en dos escalas','A republic at two scales','La Constitución organizó los poderes. El cuartillo llevó el nombre de la República al mercado.','The constitution organized public power. A small coin brought the Republic’s name to market.'],
 ['Desde Santiago','From Santiago','El acta presenta los motivos de la Restauración. La circular alerta sobre el peligro para la ciudad.','The act explains the Restoration. The circular warns of danger to the city.'],
 ['Desde Estados Unidos','From the United States','Hazard defendía la anexión. Décadas después, un acuerdo dio a Washington poder sobre las aduanas.','Hazard favored annexation. Decades later, an agreement gave Washington power over customs.'],
 ['Entre el camino y el despacho','On the road and in the office','La postal muestra una excursión en años de ocupación. El convenio registra la retirada de las tropas.','A postcard depicts an outing during the occupation. The agreement records the withdrawal.'],
 ['Aduana y frontera','Customs and borders','Un tratado reguló el cobro en las aduanas. El otro delimitó el territorio de dos Estados vecinos.','One treaty regulated customs collection. The other defined two neighboring states’ territories.'],
 ['Libertad en el bolsillo','Liberty in a pocket','La moneda muestra a Libertad. El documento deja ver el poder del partido de la dictadura.','The coin shows Liberty. The document reveals the power of the dictatorship’s party.'],
 ['Regalar y conmemorar','Gifts and anniversaries','La mecedora fue un regalo diplomático. La moneda recordó la Restauración cien años después.','The chair was a diplomatic gift. The coin marked a century since the Restoration.'],
 ['La paz y el día siguiente','Peace and the next day','Ambos textos se publicaron juntos. Uno reconoció al gobierno provisional y el otro fijó sus reglas.','The texts appeared together. One recognized the provisional government. The other set its rules.'],
 ['Lo que se cuenta y lo que se oye','What gets counted and heard','El registro electoral cuenta votos. El disco conserva voces y música que una tabla de cifras deja fuera.','Election records count votes. The record preserves voices and music that numbers leave out.'],
 ['La memoria y el voto','Memory and voting','La moneda recuerda a Colón. Dos años después, la crisis electoral abrió un debate constitucional.','The coin recalls Columbus. Two years later, an electoral crisis sparked constitutional debate.'],
 ['El fuelle en la portada','Bellows on the cover','Busca en la portada roja los pliegues del instrumento que toca La India Canela.','Find the folds of La India Canela’s instrument on the red album cover.'],
 ['Dos ritmos que se encuentran','Two interlocking rhythms','El golpe sobre el parche y el roce sobre el metal se escuchan juntos en el merengue.','A stroke on a drumhead meets the scrape of metal in merengue.'],
 ['El país en la cartera','A country in a wallet','Un documento identifica al viajero. El billete lleva una imagen de Santo Domingo de mano en mano.','One document identifies a traveler. The bill carries an image of Santo Domingo from hand to hand.'],
 ['Votar y pedir cuentas','Voting and accountability','La cédula identifica al votante. El presupuesto permite seguir el destino previsto de los fondos públicos.','The card identifies a voter. The budget lets people trace plans for public money.']
];
export function comparison(g,z){
  if(z>0&&z<6)return;
  const other=companionId(z);
  if(owned(g,z)&&owned(g,other))return pairs[other-30];
}

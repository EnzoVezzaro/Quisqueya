// Campaign order is part of the save format. The historical notes describe
// the period, independently of the fictional family and playable objectives.
function cassa(pages) {
  return {
    source: 'R. Cassá · Historia de la RD, pp. '+pages,
    url: 'https://juanbosch.org/wp-content/uploads/2024/03/Historia-Rep.-Dom.pdf#page='+parseInt(pages,10)
  };
}
function metz(page,end=page) {
  return {
    source: 'H. Metz · Country Studies, '+(end===page?'p. '+page:'pp. '+page+'–'+end),
    url: 'https://tile.loc.gov/storage-services/master/frd/frdcstdy/do/dominicanrepubli00metz/dominicanrepubli00metz.pdf#page='+(page+32)
  };
}
const digital = {
  source: 'Jáquez · Desinformación y democracia, p. 188',
  url: 'https://democraciadigital.pe/sites/default/files/libro-desinformacion-y-democracia.pdf#page=189'
};

export const chapters = [
  {
    date:'<1492',title:['Quisqueya ancestral','Ancestral Quisqueya'],
    body:[
      'En las aldeas taínas, las familias compartían las labores del conuco y el reparto de alimentos. De la yuca amarga hacían casabe. En la isla también vivían otros pueblos.',
      'In Taíno villages, families shared farming work and distributed food. They made casabe bread from bitter cassava. Other peoples also lived on the island.'
    ],...cassa('14–18')
  },
  {
    date:'1492–1502',title:['Los barcos del horizonte','Sails on the horizon'],
    body:[
      'En diciembre de 1492 llegó la expedición de Colón. En su segundo viaje vinieron colonos, artesanos y sacerdotes. Los españoles exigieron tributo a los pueblos indígenas.',
      'Columbus’s expedition arrived in December 1492. His second voyage brought settlers, artisans and priests. The Spanish demanded tribute from Indigenous communities.'
    ],...cassa('21–25')
  },
  {
    date:'1502–1533',title:['La resistencia','Resistance'],
    body:[
      'La encomienda impuso trabajo forzado. En el Bahoruco, el cacique Enriquillo y su gente resistieron durante años. En 1533 negociaron la paz con representantes de la Corona.',
      'The encomienda system imposed forced labor. In the Bahoruco mountains, the cacique Enriquillo and his people resisted for years. In 1533 they negotiated peace with the Crown.'
    ],...cassa('46–50')
  },
  {
    date:'1533–1605',title:['El precio del azúcar','The price of sugar'],
    body:[
      'Los ingenios dependían del trabajo de africanos esclavizados. Algunos escaparon y fundaron comunidades en los montes. A esos refugios se les llamó palenques.',
      'Sugar mills relied on the labor of enslaved Africans. Some escaped and built communities in the hills. These settlements were known as palenques.'
    ],...cassa('52–60')
  },
  {
    date:'1605–1606',title:['Las devastaciones','Forced removals'],
    body:[
      'Para frenar el contrabando, Osorio obligó a poblaciones del norte y del oeste a mudarse. Los nombres de Monte Plata y Bayaguana conservan los de los pueblos que dejaron atrás.',
      'To curb smuggling, Osorio forced communities in the north and west to relocate. The names Monte Plata and Bayaguana preserve those of the towns people left behind.'
    ],...cassa('68–69')
  },
  {
    date:'1606–1697',title:['Una isla dividida','A divided island'],
    body:[
      'Desde la isla de la Tortuga, los asentamientos franceses se extendieron hacia el oeste de La Española. En 1697, al pactar la paz, España aceptó la presencia francesa allí.',
      'French settlement spread from Tortuga Island to western Hispaniola. In 1697, as part of a peace settlement, Spain accepted the French presence there.'
    ],...cassa('78–84')
  },
  {
    date:'1697–1791',title:['Dos colonias','Two colonies'],
    body:[
      'Los hatos del este abastecían a la colonia francesa de Saint-Domingue, donde se cultivaban caña y café en grandes plantaciones. Había esclavitud en ambas colonias.',
      'Eastern ranches supplied the French colony of Saint-Domingue, where large plantations grew cane and coffee. Slavery existed in both colonies.'
    ],...cassa('84–93')
  },
  {
    date:'1791–1804',title:['La revolución haitiana','The Haitian Revolution'],
    body:[
      'En 1791, personas esclavizadas se alzaron en Saint-Domingue. Tras años de lucha por la libertad y contra el dominio francés, en 1804 se proclamó la independencia de Haití.',
      'In 1791, enslaved people rose up in Saint-Domingue. After years of struggle for freedom and against French rule, Haiti declared independence in 1804.'
    ],...metz(268,272)
  },
  {
    date:'1804–1821',title:['Entre imperios','Between empires'],
    body:[
      'Haití ya era independiente. Al este, en cambio, seguían gobernando los franceses. Tras la rendición de sus tropas en 1809, Santo Domingo volvió al dominio español.',
      'Haiti was independent, but France still governed the east. When French troops surrendered in 1809, Santo Domingo returned to Spanish rule.'
    ],...cassa('101–104')
  },
  {
    date:'1821–1822',title:['La independencia efímera','Short-lived independence'],
    body:[
      'En diciembre de 1821, Núñez de Cáceres proclamó el Estado Independiente de Haití Español. El nuevo gobierno mantuvo la esclavitud, una decisión cuestionada incluso en Santiago.',
      'In December 1821, Núñez de Cáceres declared the Independent State of Spanish Haiti. The new government kept slavery in place, a decision challenged in Santiago.'
    ],...cassa('108–109')
  },
  {
    date:'1822–1844',title:['La unificación','Unification'],
    body:[
      'Bajo el gobierno haitiano de Boyer se abolió la esclavitud en el este en 1822. En 1838, Duarte fundó La Trinitaria, una sociedad secreta que buscaba la independencia.',
      'Under the Haitian government of Boyer, slavery was abolished in the east in 1822. In 1838 Duarte founded La Trinitaria, a secret society seeking independence.'
    ],...cassa('112–119')
  },
  {
    date:'1844–1861',title:['La República','The Republic'],
    body:[
      'Antes del 27 de febrero de 1844, circularon copias de un manifiesto independentista. Tras proclamarse la separación de Haití, la nueva República Dominicana afrontó guerras y pugnas internas.',
      'Copies of an independence manifesto circulated before February 27, 1844. After declaring separation from Haiti, the new Dominican Republic faced wars and internal struggles.'
    ],...cassa('123–124')
  },
  {
    date:'1861–1865',title:['La Restauración','Restoration'],
    body:[
      'Santana anexó el país a España en 1861. Los restauradores establecieron un gobierno en Santiago y extendieron la lucha desde el Cibao. La República recuperó su soberanía en 1865.',
      'Santana annexed the country to Spain in 1861. Restoration fighters set up a government in Santiago and spread the struggle beyond the Cibao. The Republic regained sovereignty in 1865.'
    ],...cassa('147–158')
  },
  {
    date:'1865–1916',title:['La República fragmentada','A fragmented republic'],
    body:[
      'Las luchas entre caudillos y la deuda externa limitaron el margen del gobierno. En 1907 un convenio formalizó el control estadounidense de la recaudación aduanera.',
      'Rival political leaders and foreign debt constrained the government. A 1907 convention formalized US control of customs revenue collection.'
    ],...cassa('188–193')
  },
  {
    date:'1916–1924',title:['La ocupación','Occupation'],
    body:[
      'Estados Unidos ocupó el país en 1916. En el Este, campesinos y trabajadores rurales resistieron mientras se expandían los cañaverales. La ocupación terminó en 1924.',
      'The United States occupied the country in 1916. In the east, farmers and rural workers resisted as sugarcane fields expanded. The occupation ended in 1924.'
    ],...cassa('195–205')
  },
  {
    date:'1924–1930',title:['El ascenso del poder','The rise to power'],
    body:[
      'Horacio Vásquez prolongó su mandato. En medio de la crisis de 1930, Rafael Trujillo aprovechó su posición al frente del ejército para acceder a la presidencia.',
      'Horacio Vásquez extended his term. Amid the crisis of 1930, Rafael Trujillo used his position as head of the army to gain the presidency.'
    ],...cassa('210–211')
  },
  {
    date:'1930–1961',title:['El Jefe','El Jefe'],
    body:[
      'Trujillo ordenó la matanza de haitianos de 1937. Su dictadura persiguió a la oposición. En 1960 el régimen asesinó a las hermanas Patria, Minerva y María Teresa Mirabal.',
      'Trujillo ordered the 1937 massacre of Haitians. His dictatorship persecuted dissidents. In 1960 the regime murdered the sisters Patria, Minerva and María Teresa Mirabal.'
    ],...cassa('211–226')
  },
  {
    date:'1961–1963',title:['La esperanza','Hope'],
    body:[
      'Tras la muerte de Trujillo en 1961, jóvenes y trabajadores exigieron cambios. Juan Bosch ganó las elecciones de diciembre de 1962 y asumió la presidencia en febrero de 1963.',
      'After Trujillo’s death in 1961, young people and workers demanded change. Juan Bosch won the December 1962 election and took office in February 1963.'
    ],...cassa('228–232')
  },
  {
    date:'1963–1965',title:['Revolución constitucionalista','Constitutionalist revolution'],
    body:[
      'Un golpe depuso a Bosch en septiembre de 1963. El levantamiento constitucionalista de abril de 1965 buscó su regreso. En plena guerra civil, Estados Unidos intervino militarmente.',
      'A coup ousted Bosch in September 1963. The April 1965 constitutionalist uprising sought his return. The United States intervened militarily during the civil war.'
    ],...cassa('233–235')
  },
  {
    date:'1966–1978',title:['Los doce años','The twelve years'],
    body:[
      'Durante los doce años de Joaquín Balaguer crecieron la economía y la inversión en obras públicas. La represión afectó a sindicatos y opositores. Hubo presiones sobre candidatos.',
      'During Joaquín Balaguer’s twelve years, the economy grew and public investment rose. Repression affected unions and political opponents. Candidates faced pressure.'
    ],...metz(46)
  },
  {
    date:'1978–1996',title:['La cuota y el voto','Sugar quota and the vote'],
    body:[
      'En 1994, tras denuncias de fraude, Estados Unidos presionó a Balaguer para sellar la frontera durante el embargo contra Haití. Un pacto acortó su mandato y llevó a elecciones en 1996.',
      'In 1994, amid fraud allegations, the United States pressed Balaguer to seal the border during the embargo on Haiti. A pact cut his term short and led to elections in 1996.'
    ],
    source:'E. Sagás · Las elecciones de 1994 y 1996 (2001)',
    url:'https://www.redalyc.org/pdf/128/12801103.pdf'
  },
  {
    date:'1996–2010',title:['Narcotráfico y poder','Drugs and power'],
    body:[
      'El país se volvió una ruta de cocaína hacia Estados Unidos y Europa. Desde 1998 una ley permitió extraditar a dominicanos, y la DEA tenía un centro de inteligencia dentro de la DNCD.',
      'The country became a cocaine route to the United States and Europe. From 1998 a law allowed Dominicans to be extradited, and the DEA ran an intelligence center inside the DNCD.'
    ],
    source:'Departamento de Estado · INCSR 2006, Caribe',
    url:'https://2009-2017.state.gov/j/inl/rls/nrcrpt/2006/vol1/html/62108.htm'
  },
  {
    date:'2010–2020',title:['La embajada','The embassy'],
    body:[
      'En 2018, Washington llamó a consultas a su embajadora cuando el país cambió Taiwán por China. En 2019, Pompeo llamó a Medina mientras se movía una reforma para reelegirlo. Medina desistió.',
      'In 2018, Washington recalled its ambassador when the country switched from Taiwan to China. In 2019, Pompeo called Medina as a reform to reelect him moved forward. Medina backed down.'
    ],
    source:'Departamento de Estado · 7/9/2018 y 11/7/2019',
    url:'https://2017-2021.state.gov/secretary-pompeos-call-with-the-president-of-the-dominican-republic-danilo-medina/'
  },
  {
    date:'2020–2025',title:['Aliado estratégico','Strategic ally'],
    body:[
      'En noviembre de 2025, el país abrió San Isidro y Las Américas a aviones de EE. UU. Su campaña antidrogas en el Caribe ya había matado al menos a 83 personas en lanchas.',
      'In November 2025, the country opened San Isidro and Las Américas to US aircraft. Their anti-drug campaign in the Caribbean had already killed at least 83 people on boats.'
    ],
    source:'AP · 26 de noviembre de 2025',
    url:'https://apnews.com/article/dominican-republic-hegseth-us-drugs-deal-4c98841f8b2a1222ff0514014d0baf4f'
  },
  {
    date:'2026',title:['Pan y circo','Bread and circuses'],
    body:[
      'Sátira: El Sistema es inventado. Lo real: en 2026 se prorrogó el uso de San Isidro y Las Américas por EE. UU. y el país aceptó recibir a migrantes de otros países en tránsito.',
      'Satire: El Sistema is fictional. What is real: in 2026, US use of San Isidro and Las Américas was extended, and the country agreed to take in migrants from other countries in transit.'
    ],
    source:'Listín Diario · 13 de mayo de 2026',
    url:'https://listindiario.com/la-republica/gobierno/20260513/permiso-aeropuertos-eeuu-31-octubre_905604.html'
  }
];

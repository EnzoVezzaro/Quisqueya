// One row per person, in inheritance order. A new date alone never
// changes the character's body, clothing or animation set.
const names=['Yaí','Aroa','Inés','Tomás','Catalina','Simón','Solange','Jacinto','Clara','Julián','Ana','Berto','Elena','Luz','Mar'];
export const generations=[
  0,0,0,0,0,0, 0,1,2,3,4,5,6,7,7,8,8,9,9,10,10,11,11,12,12,12,13,13,14,14
];
export const eraCast=generations.map(i=>names[i]);

// Art, starting focal point, terrain and ambient motion, from chapter II.
// The court and the river in the opening chapter also have separate vistas.
export const sceneryPlan=[
  ['llegada',      .50,0,'birds'],
  ['bg_bahoruco',  .12,0,'birds'],
  ['bg_azucar',    .10,0,'cane'],
  ['bg_osorio',    .04,0,'ash'],
  ['colonia',      .22,1,'birds'],
  ['bg_canaveral', .48,0,'cane'],
  ['bg_revolucion',.26,0,'ash'],
  ['bg_puerto',    .03,1,'birds'],
  ['bg_plaza',     .41,1,'paper'],
  ['bg_aldea',     .29,0,'birds'],
  ['patria',       .42,2,'paper'],
  ['bg_sierra',    .10,0,'rain'],
  ['bg_aduana',    .15,1,'paper'],
  ['mill',         .40,0,'cane'],
  ['bg_calle',     .37,2,'paper'],
  ['bg_poder',     .36,2,'rain'],
  ['bg_imprenta',  .18,2,'paper'],
  ['bg_puente',    .40,3,'ash'],
  ['bg_prensa',    .32,3,'paper'],
  ['bg_escuela',   .25,3,'paper'],
  ['bg_barrio',    .24,3,'birds'],
  ['bg_justicia',  .40,3,'paper'],
  ['tower',        .22,4,'screens'],
  ['bg_malecon',   .32,4,'screens']
];

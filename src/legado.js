// Fictional voices, never attributed to a historical person. These objects
// frame the archive entries, not claims of provenance or recovered quotations.
const legacy=[
 ['Cuento tres velas. Corre al otro poblado y escucha lo que vieron.','I count three sails. Ask the next village what they saw.'],
 ['Hoy dormimos en el monte. Deja una señal donde cambia el camino.','We sleep in the hills tonight. Mark the turning.'],
 ['Mi hermana salió del ingenio. Si reconoces este nombre, búscala.','My sister left the mill. If you recognize this name, find her.'],
 ['Nos mandan tierra adentro. Ayúdame a encontrar a mis vecinos.','They are sending us inland. Help me find my neighbors.'],
 ['El trazo acaba en la costa. ¿Dónde quedó nuestra ruta?','The line ends at the shore. Where is our route?'],
 ['Cruza con las noticias del hato. Al otro lado esperan respuesta.','Carry the news from the ranch. They are waiting across the way.'],
 ['Aquí dice libertad. Pregunta en la plantación qué cambió.','This says freedom. Ask on the plantation what changed.'],
 ['Cambió el gobierno. ¿Todavía vale el permiso de ayer?','The government changed. Is yesterday’s permit still valid?'],
 ['Leamos el papel en la plaza. ¿De quién es la independencia?','Read it in the square. Whose independence is it?'],
 ['Mi abuela nació esclavizada. Quiere que sepas cuándo fue libre.','My grandmother was born enslaved. She wants you to know when she was free.'],
 ['Haz tres copias. Si una se pierde, las otras llegarán.','Make three copies. If one goes missing the others will arrive.'],
 ['El paso está cerrado. Busca un camino por las lomas.','The pass is closed. Find a route through the hills.'],
 ['Lo cobraron en el puerto. Busca quién recibió el dinero.','They collected at the port. Find out who received the money.'],
 ['Desde el ingenio se oye poco. Lleva esta carta al pueblo.','Little news leaves the mill. Get this letter to town.'],
 ['Han cerrado la entrada. Todavía nos queda el patio.','They closed the entrance. We can still meet in the yard.'],
 ['Memoriza los nombres. Guarda la carta donde no puedan leerla.','Remember the names. Hide the letter where they cannot read it.'],
 ['Ya podemos imprimir las propuestas. Reparte también las que no te gustan.','We can print proposals now. Hand out the ones you disagree with too.'],
 ['Nos queda una emisora. Avisa dónde están recogiendo medicinas.','One transmitter still works. Tell people where to bring medicine.'],
 ['El periódico salió sin la última página. Tengo una copia.','The newspaper is missing its last page. I kept a copy.'],
 ['Dos copias de una mesa. Compara las cifras antes de hablar.','Two copies from one station. Check the numbers before speaking.'],
 ['Desde la torre ven el puente. Desde mi casa toca dar la vuelta.','The tower overlooks the bridge. From my house it’s a long detour.'],
 ['En la marcha pidieron cuentas. Comparemos contratos y pagos.','The marchers demanded answers. Compare contracts and payments.'],
 ['Me llegó por el grupo. Antes de reenviar, busca la fecha original.','It came through the chat. Find the original date before sharing.'],
 ['¡El show va en vivo y el hospital sigue en planos! Busca las cuentas.','The show is live and our hospital is still a drawing! Find the accounts.']
];
export const dialogue=z=>legacy[z-6].slice();
export const finds=g=>[g.archive,g.gallery||0].reduce((n,bits)=>n+bits.toString(2).split('1').length-1,0);
export const talents=[
 [3,'Imán de materiales','Supply magnet'],
 [8,'Impulso abre paso','Dash clears a path'],
 [15,'Curación al publicar','Publishing heals'],
 [22,'Resiste el ruido viral','Viral resistance']
];
export function milestone(g){
  const n=finds(g);
  return talents.find(t=>t[0]===n);
}

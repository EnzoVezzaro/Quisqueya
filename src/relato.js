// Order follows libro.js. Opening and bridge are a fictional first-person voice.
// The narrator's outcome has a corresponding Q01–Q25 record in HISTORICAL_CLAIMS.json.
function scene(place, opening, outcome, bridge) {
  return { place, opening, outcome, bridge }
}

export const stories = [
  scene(
    ['El batey', 'The batey'],
    ['El río creció anoche. Si rescatamos la yuca, habrá casabe para todo el batey.', 'The river rose last night. Save the cassava and everyone in the village can eat.'],
    ['Antes de 1492, las comunidades taínas cultivaban yuca y hacían casabe.', 'Before 1492, Taíno communities grew cassava and baked it into flatbread.'],
    ['Ya bajó el agua. ¿Ves esas velas? Desde la costa las podremos contar.', 'The water is receding. See those sails? We can count them from the shore.']
  ),
  scene(
    ['Costa norte', 'North coast'],
    ['Conozco cada canoa de esta costa. Esas velas no son nuestras. Voy a avisar.', 'I know every canoe on this coast. Those sails are new. I have to warn the others.'],
    ['Tras el naufragio de la Santa María en 1492, los españoles levantaron el fuerte de La Navidad.', 'After the Santa María ran aground in 1492, the Spanish built the fort of La Navidad.'],
    ['Aroa, hija, guarda esta vasija. Te enseñaré la ruta que lleva al monte.', 'Aroa, my daughter, keep this vessel. I’ll show you the trail into the hills.']
  ),
  scene(
    ['Sierra de Bahoruco', 'Bahoruco mountains'],
    ['Mi madre me enseñó a leer las piedras. Hoy me toca marcar el paso para las familias.', 'Mother taught me to read the stones. Today I’ll mark a safe path for the families.'],
    ['En 1533, tras años de resistencia en el Bahoruco, Enriquillo pactó la paz con la Corona.', 'In 1533, after years of resistance in Bahoruco, Enriquillo made peace with the Crown.'],
    ['Dejo una señal al pie de la loma. Desde los cañaverales también se ve.', 'I’ll leave a sign at the foot of the hill. You can see it from the cane fields, too.']
  ),
  scene(
    ['Un ingenio de la colonia', 'A colonial sugar mill'],
    ['Mi hermana salió del ingenio. Bordé su nombre para poder preguntar por ella sin hablar.', 'My sister got out of the mill. I stitched her name so I can ask about her in silence.'],
    ['Personas africanas esclavizadas escaparon y fundaron comunidades libres llamadas palenques.', 'Enslaved Africans escaped and founded free communities known as palenques.'],
    ['Voy a bordar los demás nombres. Si nos separan, sabremos a quién buscar.', 'I’ll stitch the other names. If we’re torn apart, we’ll know who to look for.']
  ),
  scene(
    ['Banda norte', 'Northern settlements'],
    ['Nos mandan al sur y queman lo que dejamos. Antes de irme tengo que reunir a los vecinos.', 'They are sending us south and burning what we leave. First I have to gather the neighbors.'],
    ['En 1605 y 1606 Osorio despobló el norte y quemaron sus bohíos. Así surgieron Monte Plata y Bayaguana.', 'In 1605–1606 Osorio emptied the north and its homes were burned. Monte Plata and Bayaguana arose.'],
    ['No sé quién volverá a la costa. Voy a dibujar el camino antes de que se me olvide.', 'I don’t know who’ll return to the coast. I’ll draw the way back while I remember it.']
  ),
  scene(
    ['Costa occidental', 'Western coast'],
    ['La carta de navegación termina aquí. Pero mi familia recuerda otra entrada a la bahía.', 'The sea chart ends here. My family remembers another way into the bay.'],
    ['En 1697, España reconoció la presencia francesa en el oeste de la isla.', 'In 1697, Spain recognized the French presence in the west of the island.'],
    ['Marco la entrada en la carta. Alguien del hato viene a buscar noticias.', 'I’ll mark the passage on the chart. Someone from the cattle ranch is coming for news.']
  ),
  scene(
    ['Camino del hato', 'The cattle trail'],
    ['Llevo noticias del hato. Dos gobiernos se reparten la isla y mi gente vive a ambos lados.', 'I carry news from the ranch. Two governments divide the island. My people live on both sides.'],
    ['Las dos colonias comerciaban con ganado. En ambas existía la esclavitud.', 'The two colonies traded cattle. Both practiced slavery.'],
    ['La cuenta dice cuánto vale una res. ¿Dónde se escribe la historia de quien la cuida?', 'The ledger tells me what a cow is worth. Who writes down the herder’s story?']
  ),
  scene(
    ['Saint-Domingue', 'Saint-Domingue'],
    ['Aquí dice libertad. Quiero oír qué significa esa palabra para quienes trabajan en el campo.', 'It says freedom here. I want to hear what that word means to the people working the fields.'],
    ['La insurrección de 1791 abrió la revolución que culminó con la independencia de Haití en 1804.', 'The 1791 uprising began the revolution that led to Haitian independence in 1804.'],
    ['Mando una copia al puerto del este. Quiero saber qué leyes rigen allá.', 'I’ll send a copy to the eastern port. I want to know which laws apply there.']
  ),
  scene(
    ['Puerto de Santo Domingo', 'Port of Santo Domingo'],
    ['Ayer pasé con este permiso. Hoy me exigen otro sello. ¿Quién manda en el puerto?', 'Yesterday this permit got me through. Today they want a new stamp. Who runs the port?'],
    ['En 1809, la parte oriental de la isla volvió al dominio español.', 'In 1809, the eastern part of the island returned to Spanish rule.'],
    ['Conservo los dos sellos. En la plaza ya se discute quién debe gobernarnos.', 'I’ll keep both stamps. People in the square are debating who should govern us.']
  ),
  scene(
    ['Plaza de Santo Domingo', 'Santo Domingo square'],
    ['Me toca copiar la proclama. Antes de leerla en la plaza quiero saber a quién deja fuera.', 'I have to copy the proclamation. Before I read it in the square, I want to know who it leaves out.'],
    ['El Estado Independiente de Haití Español, proclamado en 1821, mantuvo la esclavitud.', 'The Independent State of Spanish Haiti, proclaimed in 1821, kept slavery in place.'],
    ['Guardo este papel junto a la carta de una abuela que todavía espera su libertad.', 'I’ll keep this page with a letter from a grandmother still waiting for her freedom.']
  ),
  scene(
    ['Este de la isla', 'Eastern Hispaniola'],
    ['Abuela quiere contarme el día en que fue libre. Voy a guardar su voz junto a la proclama.', 'Grandmother wants to tell me about the day she became free. I’ll keep her story with the proclamation.'],
    ['En 1822, bajo el gobierno haitiano de Jean-Pierre Boyer, se abolió la esclavitud en el este.', 'In 1822, the Haitian government of Jean-Pierre Boyer abolished slavery in the east.'],
    ['Abuela me enseñó a guardar palabras. Hoy me piden que las haga circular.', 'Grandmother taught me to preserve words. Now I’ve been asked to spread them.']
  ),
  scene(
    ['Santo Domingo', 'Santo Domingo'],
    ['Tres copias del manifiesto, tres caminos. Si se cierra una calle, aún quedan dos.', 'Three copies of the manifesto, three routes. If one street closes, there are still two.'],
    ['El 27 de febrero de 1844 se proclamó la independencia dominicana en Santo Domingo.', 'Dominican independence was proclaimed in Santo Domingo on February 27, 1844.'],
    ['Envío la última copia a la sierra. Allí también se decidirá el futuro de la República.', 'I’ll send the last copy to the mountains. The Republic’s future will be decided there, too.']
  ),
  scene(
    ['Sierra dominicana', 'Dominican highlands'],
    ['Mi pueblo quedó aislado. Si alcanzo la otra loma, podremos volver a hablarnos.', 'My village is cut off. If I reach the next ridge, we can get word to each other again.'],
    ['En 1865 terminó la anexión a España y se restauró la República Dominicana.', 'In 1865, annexation to Spain ended and the Dominican Republic was restored.'],
    ['Volvemos a comerciar con el puerto. Quiero saber adónde van los cobros de la aduana.', 'We’re trading with the port again. I want to know where the customs money goes.']
  ),
  scene(
    ['Aduana del puerto', 'Port customs house'],
    ['Traigo un recibo del puerto. Si encuentro el libro de aduanas, podré seguir el dinero.', 'I have a receipt from the port. If I find the customs ledger, I can follow the money.'],
    ['La convención de 1907 formalizó el control estadounidense de las aduanas dominicanas.', 'The 1907 convention formalized US control over Dominican customs.'],
    ['Le dejo las cuentas a Ana. Ella conoce a las familias que esperan noticias en el ingenio.', 'I’ll leave the accounts with Ana. She knows the families waiting for news at the mill.']
  ),
  scene(
    ['El cañaveral', 'The cane fields'],
    ['Llevo cartas del ingenio. Si llego al pueblo, sabrán qué les pasa a las familias de aquí.', 'I carry letters from the mill. If I get to town, people will hear what our families are facing.'],
    ['La ocupación militar estadounidense de la República Dominicana duró de 1916 a 1924.', 'The US military occupation of the Dominican Republic lasted from 1916 to 1924.'],
    ['Hoy recibí una respuesta. Nos convocan a una reunión. Esta vez quiero hablar en persona.', 'A reply came today. We’ve been invited to a meeting. This time I want to speak in person.']
  ),
  scene(
    ['Patios de la capital', 'Capital courtyards'],
    ['Cerraron el salón. Conozco un patio donde todavía cabe el barrio entero.', 'They locked the hall. I know a courtyard big enough for the whole neighborhood.'],
    ['En 1930, Rafael Trujillo llegó al poder y comenzó una dictadura.', 'In 1930, Rafael Trujillo came to power and a dictatorship began.'],
    ['Berto, guarda esta carta. Por primera vez he tenido miedo de firmarla.', 'Berto, keep this letter safe. For the first time, I was afraid to sign my name.']
  ),
  scene(
    ['Calles de la capital', 'Streets of the capital'],
    ['Conozco la letra de Ana. De noche alumbran las aceras: camino por la sombra o no llego.', 'I know Ana’s handwriting. At night they light the sidewalks: I keep to the shadows or I don’t arrive.'],
    ['Tras décadas de represión, Trujillo fue asesinado el 30 de mayo de 1961.', 'After decades of repression, Trujillo was assassinated on May 30, 1961.'],
    ['Durante años escondí las cartas. Ahora sueño con ver nuestros nombres en la imprenta.', 'For years I hid our letters. Now I dream of seeing our names in print.']
  ),
  scene(
    ['Imprenta del barrio', 'Neighborhood print shop'],
    ['Me faltan letras para armar la imprenta. Quiero que el barrio lea todas las propuestas.', 'I’m missing type for the press. I want the neighborhood to read every proposal.'],
    ['Juan Bosch ganó las elecciones de 1962 y asumió la presidencia en febrero de 1963.', 'Juan Bosch won the 1962 election and took office in February 1963.'],
    ['Elena se lleva las primeras hojas. Su voz en la radio llega más lejos que mi imprenta.', 'Elena takes the first pages. Her voice on the radio travels farther than my press.']
  ),
  scene(
    ['Santo Domingo', 'Santo Domingo'],
    ['Queda una emisora al aire. Necesito avisar al barrio dónde están reuniendo medicinas.', 'One station is still on the air. I need to tell the neighborhood where to bring medicine.'],
    ['Tras el golpe de 1963, en abril de 1965 estalló la guerra civil e intervino Estados Unidos.', 'After the 1963 coup, civil war broke out in April 1965 and the United States intervened.'],
    ['Guardé el guion de cada emisión. Si se apaga la radio, aún nos queda el papel.', 'I saved every broadcast script. If the radio goes silent, we still have the pages.']
  ),
  scene(
    ['Redacción de la capital', 'Capital newsroom'],
    ['Al diario le falta una página. Tengo que encontrar el original para saber qué quitaron.', 'A page is missing from the paper. I need the original to see what was cut.'],
    ['Durante los doce años de Balaguer, el crecimiento económico coexistió con la represión política.', 'During Balaguer’s twelve years in power, economic growth coexisted with political repression.'],
    ['Aprendí a comparar copias en la redacción. Ahora me piden que revise actas de votación.', 'I learned to compare copies in the newsroom. Now I’ve been asked to check vote tallies.']
  ),
  scene(
    ['Colegio electoral', 'Polling station'],
    ['Dos actas de una misma mesa, y medio mundo mirando. Antes de salir al aire, voy a cotejar cada cifra.', 'Two tallies from one table, and the world is watching. I’ll check every number before going on air.'],
    ['Tras la crisis de 1994 y la presión de Washington, un pacto adelantó las presidenciales a 1996.', 'After the 1994 crisis and pressure from Washington, a pact moved the next election up to 1996.'],
    ['Luz me pide que salgamos de la cabina. Hay barrios enteros que nunca salen al aire.', 'Luz wants us to leave the studio. Whole neighborhoods never make it on air.']
  ),
  scene(
    ['Barrios de Santo Domingo', 'Santo Domingo barrios'],
    ['Anoche llegó una lancha y hoy hay yipetas nuevas en el barrio. Ven, vamos a preguntar casa por casa.', 'A speedboat landed last night, and today there are new SUVs in the barrio. Come, let’s ask door to door.'],
    ['En 2005 se extraditó a EE. UU. a Quirino Paulino, excapitán del Ejército, por 1.387 kilos de cocaína.', 'In 2005, former army captain Quirino Paulino was extradited to the US over 1,387 kilos of cocaine.'],
    ['Nadie quiere hablar de la lancha. Pero todos preguntan cuánto costó el puente nuevo.', 'Nobody wants to talk about the speedboat. But everyone asks what the new bridge cost.']
  ),
  scene(
    ['Calles de Santo Domingo', 'Streets of Santo Domingo'],
    ['Traigo una carpeta a la marcha. Ayúdame a comparar lo contratado con lo que se pagó.', 'I brought a folder to the march. Help me compare the contract with what was paid.'],
    ['En 2016, un acuerdo judicial en EE. UU. reveló 92 millones de dólares en sobornos de Odebrecht aquí.', 'In 2016, a US plea agreement revealed 92 million dollars in Odebrecht bribes in the country.'],
    ['Mar, guarda el original. Una foto de estas páginas puede circular sin fecha ni contexto.', 'Mar, keep the original. A photo of these pages might spread without a date or context.']
  ),
  scene(
    ['Santo Domingo', 'Santo Domingo'],
    ['En el grupo dicen que hay marines en San Isidro. Antes de compartirlo, voy a buscar el comunicado.', 'The group chat says there are marines at San Isidro. Before I share it, I’ll find the statement.'],
    ['En 2024, un tribunal de Florida condenó al exdiputado Miguel Gutiérrez a 16 años por narcotráfico.', 'In 2024, a Florida court gave former deputy Miguel Gutiérrez 16 years for drug trafficking.'],
    ['Encontré la foto completa: no es San Isidro, es una tarima. Detrás, prometen un hospital.', 'I found the full photo: it’s not San Isidro, it’s a stage. Behind it, they promise a hospital.']
  ),
  scene(
    ['Santo Domingo · Sátira', 'Santo Domingo · Satire'],
    ['¡Otra gala en vivo! Mientras el barrio mira la pantalla, voy a buscar las cuentas del hospital.', 'Another live show! While everyone watches the screen, I’ll look for the hospital accounts.'],
    ['Sátira de 2026. El barrio publicó las cuentas del hospital ficticio. El edificio sigue en planos.', '2026 satire. The neighborhood published the fictional hospital accounts. The building is still on paper.'],
    ['Apagué la pantalla. Mañana volvemos a reunirnos. ¿Qué harías tú con lo que sabemos?', 'I switched off the screen. Tomorrow we meet again. What would you do with what we know?']
  )
]

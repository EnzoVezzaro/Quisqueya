// Stable chapter I discovery order. Text index 0 is Spanish and 1 is English.
const history = 'https://juanbosch.org/wp-content/uploads/2024/03/Historia-Rep.-Dom.pdf#page=';
const art = 'https://resources.metmuseum.org/resources/metpublications/pdf/Arte_del_mar_Art_of_the_Early_Caribbean.pdf#page=';

export const entries = [
  {
    title: ['De la yuca al casabe', 'From cassava to bread'],
    body: [
      'En el conuco se cultivaban yuca, batata y auyama. Las familias compartían las tareas y repartían los alimentos. El casabe de yuca sigue en la mesa tanto en Haití como en República Dominicana.',
      'Families grew cassava, sweet potatoes and squash in their conucos. They shared tasks and distributed food. People in Haiti and the Dominican Republic still eat casabe bread.'
    ],
    source: 'Cassá · Historia de la RD, pp. 14–16 · UNESCO',
    url: history+'14'
  },
  {
    title: ['La pelota del batey', 'The batey ball'],
    body: [
      '¿Qué reunía a la gente en la plaza? Entre las ceremonias públicas de las Antillas había un juego de pelota de goma. Los cronistas españoles lo describieron desde su propia perspectiva.',
      'What brought people to the plaza? Public ceremonies in the Antilles included a game played with a rubber ball. Spanish chroniclers described it from their own perspective.'
    ],
    source: 'Doyle · Arte del mar, p. 35',
    url: art+'37'
  },
  {
    title: ['Del árbol a la canoa', 'From tree to canoe'],
    body: [
      'En el Caribe se tallaban canoas capaces de cruzar el mar. Se han encontrado remos y fragmentos de embarcaciones. ¿Qué llevarías contigo para visitar otra isla?',
      'Caribbean woodworkers carved canoes capable of crossing the sea. Archaeologists have found paddles and fragments of boats. What would you take to visit another island?'
    ],
    source: 'Doyle · Arte del mar, p. 20',
    url: art+'22'
  },
  {
    title: ['La voz de los ancestros', 'Voices of the ancestors'],
    body: [
      'Para muchas familias taínas, los cemíes vinculaban a los vivos con sus ancestros. Parte de lo que sabemos llegó en traducciones de lo que escribió un fraile, Ramón Pané.',
      'For many Taíno families, zemís connected the living with their ancestors. Part of what we know comes from translations of the writings of a friar, Ramón Pané.'
    ],
    source: 'Doyle · Arte del mar, pp. 25–26',
    url: art+'27'
  },
  {
    title: ['Rostros en el barro', 'Faces in clay'],
    body: [
      'Un cuenco taíno de los siglos XIII a XV procede del territorio dominicano actual. En la alfarería de la época se modelaban ojos, bocas y manos. ¿Qué detalles dejarías tú en el barro?',
      'A Taíno bowl from the 13th to 15th centuries comes from what is now the Dominican Republic. Potters modeled eyes, mouths and hands. What details would you leave in clay?'
    ],
    source: 'The Met · 316831 · Doyle, Arte del mar',
    url: 'https://www.metmuseum.org/art/collection/search/316831'
  },
  {
    title: ['Velas en el horizonte', 'Sails on the horizon'],
    body: [
      'En diciembre de 1492 llegó la expedición de Colón. Un grabado publicado por De Bry imagina el encuentro un siglo después. ¿Qué contarían las familias que miraban desde la costa?',
      'Columbus’s expedition arrived in December 1492. An engraving published by De Bry imagines the encounter a century later. What might the families watching from shore have told us?'
    ],
    source: 'Cassá · Historia de la RD, p. 21 · LOC',
    url: history+'21'
  }
];

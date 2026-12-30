/* © 2026 Andrés Daniel Prado Ceroni · Chamalnquimyst Labs · Durakinesis */
// linajes.js: las salas de la gran biblioteca. Para sumar material basta agregar una hoja aquí.
// Cada hoja dice de quién es la voz:
//   v:'a'  visión de Andrés · v:'c' cita textual (ref obligatoria) · v:'h' dato comprobado (fuente en FUENTES.md) · v:'m' palabras de este mundo
// Una hoja con  revisar: 1  no se muestra. Así entra la investigación nueva: primero se comprueba y después se le quita la marca.
const o = (es, en) => ({ es, en });
export const VOCES = { a: o('Visión de Andrés', 'Andrés’s vision'), c: o('Cita', 'Quotation'), h: o('Historia', 'History'), m: o('Práctica', 'Practice') };
export const GB = {
  tit: o('La gran biblioteca', 'The great library'), sub: o('Dos linajes que me acompañan. Mira, y busca el tuyo.', 'Two lineages that walk with me. Look, and seek your own.'), firma: o('Andrés Prado', 'Andrés Prado'),
  camino: o('Buscar mi camino', 'Find my path'), sentar: o('Sentarme ahora', 'Sit now'), lobos: o('Ir al planeta de los Lobos', 'Go to the planet of the Wolves'), hilo: o('De mano en mano', 'From hand to hand'),
};
export const SALAS = {
  zen: { t: o('Zen', 'Zen'), s: o('Linaje de Robert Aitken', 'Lineage of Robert Aitken'), c: 'var(--z)', sentar: 1,
    hilo: [['Yasutani Haku’un', o('Japón', 'Japan')], ['Yamada Kōun', o('Autorizó a Aitken a enseñar en 1974', 'Authorized Aitken to teach in 1974')], ['Robert Aitken', o('1917–2010 · Hawái', '1917–2010 · Hawaii')], ['John Tarrant', o('California', 'California')], ['Daniel Terragno', o('Santiago de Chile y California', 'Santiago, Chile, and California')]],
    hojas: [
      { t: o('Un prisionero encuentra el zen', 'A prisoner finds Zen'), v: 'h', p: o('Robert Aitken conoció el zen como prisionero civil en Japón, durante la guerra. Se lo mostró otro prisionero, el escritor R. H. Blyth. En 1959, él y su esposa Anne empezaron a sentarse con otros en su sala de estar, en Honolulu. Así nació Diamond Sangha.', 'Robert Aitken met Zen as a civilian prisoner in Japan, during the war. A fellow prisoner, the writer R. H. Blyth, showed it to him. In 1959 he and his wife Anne began to sit with others in their living room in Honolulu. That was the start of Diamond Sangha.') },
      { t: o('Sentarse', 'Sitting'), v: 'm', p: o('Espalda derecha, mirada baja. Cuenta los alientos del uno al diez. Si te pierdes, uno.', 'Back straight, eyes lowered. Count the breaths from one to ten. If you get lost, one.') },
      { t: o('Precepto no es mandamiento', 'A precept is not a commandment'), v: 'a', p: o('El mandamiento prohíbe desde afuera, y puede dejar culpa. El precepto se practica desde adentro: lo veo, me perdono y vuelvo. Libera de la culpa y trae autocompasión.', 'A commandment forbids from outside, and can leave guilt. A precept is practiced from inside: I see it, I forgive myself, and I return. It frees from guilt and brings self-compassion.') },
    ] },
  aikido: { t: o('Aikido', 'Aikido'), s: o('Linaje de Gérard Blaize', 'Lineage of Gérard Blaize'), c: 'var(--a)',
    hilo: [['Morihei Ueshiba', o('Fundador del aikido', 'Founder of aikido')], ['Michio Hikitsuchi', o('1923–2004 · Shingū, Japón', '1923–2004 · Shingū, Japan')], ['Gérard Blaize', o('París · 8.º dan, 2025', 'Paris · 8th dan, 2025')], ['Seibukan', o('Santiago, Puerto Varas y Temuco', 'Santiago, Puerto Varas and Temuco, Chile')]],
    hojas: [
      { t: o('Atraer', 'Drawing in'), v: 'h', p: o('Según el Seibukan de Chile, el fundador describió el aikido como el «estudio de las fuerzas atractivas».', 'According to Seibukan Chile, the founder described aikido as the “study of attractive forces”.') },
      { t: o('La práctica, no la palabra', 'Practice, not words'), v: 'c', p: o('Las palabras no quieren decir nada. Es la experiencia, lo que ocurre en la práctica lo que importa.', 'Words mean nothing. It is experience, what happens in practice, that matters.'), ref: o('Gérard Blaize, en el sitio de Aikido Seibukan Chile', 'Gérard Blaize, on the Aikido Seibukan Chile site. Our translation from Spanish') },
      { t: o('El bo', 'The bo'), v: 'h', p: o('Gérard Blaize estudió con Hikitsuchi desde 1975 y es quinto dan de Masakatsu bo-jutsu, el arte del bastón largo.', 'Gérard Blaize studied with Hikitsuchi from 1975 and holds a fifth dan in Masakatsu bo-jutsu, the art of the long staff.') },
    ] },
  juntas: { t: o('Donde se encuentran', 'Where they meet'), s: o('La visión junta', 'The shared vision'), c: 'var(--v)',
    hojas: [
      { t: o('Yo aquí, tú allá', 'I here, you there'), v: 'a', p: o('El sufrimiento nace de una ilusión: que yo estoy aquí y tú estás allá, separados. Nuestros sentidos son pequeños, y con ellos armamos una realidad. En verdad estamos entrelazados.', 'Suffering is born of an illusion: that I am here and you are there, apart. Our senses are small, and with them we build a reality. In truth we are interwoven.') },
      { t: o('El voto del bodhisattva', 'The bodhisattva vow'), v: 'a', p: o('Liberar del sufrimiento a todos los seres. A todos: eso también te incluye a ti.', 'To free all beings from suffering. All of them: that includes you, too.') },
      { t: o('El ki', 'Ki'), v: 'm', p: o('El aliento que cuentas en el cojín y el que mueve el bastón son uno solo. No es tuyo: pasa por ti.', 'The breath you count on the cushion and the one that moves the staff are the same. It is not yours: it passes through you.') },
    ] },
  uno: { t: o('Un solo trato', 'One way of treating'), s: o('Diez, dos, uno', 'Ten, two, one'), c: '#ffd58a', puntos: [10, 2, 1],
    hojas: [
      { t: o('Diez', 'Ten'), v: 'a', p: o('Un pueblo recién liberado de la esclavitud cruza el desierto. Necesita orden, y las palabras vienen escritas en piedra.', 'A people just freed from slavery crosses the desert. It needs order, and the words come written in stone.') },
      { t: o('Dos', 'Two'), v: 'h', p: o('Jesús los reúne en dos: amar a Dios, y amar al prójimo como a uno mismo (Mateo 22, 37-40).', 'Jesus gathers them into two: love God, and love your neighbor as yourself (Matthew 22:37-40).') },
      { t: o('Uno', 'One'), v: 'a', p: o('Trátate como tratas a tu prójimo. Ámate como amas a tu prójimo. Nunca te trates peor de lo que tratas a tu hijo.', 'Treat yourself as you treat your neighbor. Love yourself as you love your neighbor. Never treat yourself worse than you treat your child.') },
    ] },
  lobos: { t: o('Los Lobos', 'The Wolves'), s: o('Giorgio Tamburini', 'Giorgio Tamburini'), c: '#c9b2ff', lobos: 1,
    hojas: [
      { t: o('La semilla', 'The seed'), v: 'c', p: o('Lo fundamental es comenzar por amarnos a nosotros mismos […]. Esa es la semilla inicial del triunfo, si te amas podrás amar y, sin duda, serás amado.', 'The fundamental thing is to begin by loving ourselves […]. That is the first seed of triumph: if you love yourself you will be able to love and, without a doubt, you will be loved.'), ref: o('Giorgio Tamburini, «La última batalla de los Lobos» (2018), cap. 18', 'Giorgio Tamburini, “La última batalla de los Lobos” (2018), ch. 18. Our translation') },
      { t: o('Como a tu ser más amado', 'As your most beloved'), v: 'c', p: o('Debes pensar en ti en tercera persona, como si ese ser humano que eres fuese tu ser más amado y comenzar a hablarle y a cuidarlo […].', 'You must think of yourself in the third person, as if that human being you are were your most beloved, and begin to speak to them and care for them […].'), ref: o('«La última batalla de los Lobos», cap. 18', '“La última batalla de los Lobos”, ch. 18. Our translation') },
      { t: o('Perdonar', 'Forgiving'), v: 'c', p: o('Perdonar es trascender el dolor que nos han ocasionado y perdonarnos es trascender el dolor que hemos ocasionado […].', 'To forgive is to transcend the pain others have caused us, and to forgive ourselves is to transcend the pain we have caused […].'), ref: o('«La última batalla de los Lobos», cap. 14', '“La última batalla de los Lobos”, ch. 14. Our translation') },
    ] },
};

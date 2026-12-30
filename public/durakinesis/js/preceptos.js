/* © 2026 Andrés Daniel Prado Ceroni · Chamalnquimyst Labs · Durakinesis */
// preceptos.js: lo que se lee en la biblioteca de los preceptos. Se edita aquí, sin tocar el resto.
// Todo está escrito con palabras propias, salvo CITAS: esas son textuales, breves y con su referencia (ver FUENTES.md).
const o = (es, en) => ({ es, en });

/* el orden es el de PREC en textos.js, que trae la frase de cada piedra.
   n: nombre corto · g: signo · h: las tres hojas, [lo que reconozco, lo que me prometo] */
export const DIEZ = [
  { n: o('No matar', 'Not killing'), g: '<path d="M12 21v-9M12 13c-4.500 0-7-2.500-7-7 4.500 0 7 2.500 7 7zM12 11c0-3.500 2-6 6.500-6 0 4-2 6.500-6.500 6.500"/>', h: [
    [o('Apagué las ganas de alguien', 'I put out someone’s spark'), o('Escuchar un sueño ajeno hasta el final.', 'Hear someone’s dream to the end.')],
    [o('Traté lo vivo como cosa', 'I treated a living being as a thing'), o('Mirar a un ser vivo antes de tocarlo.', 'Look at a living being before touching it.')],
    [o('Fui cruel conmigo', 'I was cruel to myself'), o('Hablarme como a alguien que quiero.', 'Speak to myself as to someone I love.')]] },
  { n: o('No robar', 'Not stealing'), g: '<path d="M4 13c1.500 4.500 4.500 6.500 8 6.500s6.500-2 8-6.500M4 13h16"/><circle cx="12" cy="6.500" r="2.200"/>', h: [
    [o('Llegué tarde: robé tiempo', 'I was late: I stole time'), o('Llegar antes, y esperar en calma.', 'Arrive early, and wait in calm.')],
    [o('No dejé hablar: robé la palabra', 'I talked over someone: I stole their words'), o('Dejar un silencio antes de hablar.', 'Leave a silence before I speak.')],
    [o('Tomé lo que no me dieron', 'I took what was not given'), o('Preguntar antes de tomar.', 'Ask before taking.')]] },
  { n: o('No usar a nadie', 'Not using anyone'), g: '<circle cx="9" cy="12" r="5.500"/><circle cx="15" cy="12" r="5.500"/>', h: [
    [o('Miré un cuerpo, no a la persona', 'I saw a body, not the person'), o('Mirar a los ojos primero.', 'Look at the eyes first.')],
    [o('Prometí más de lo que sentía', 'I promised more than I felt'), o('Decir lo que siento, aunque sea poco.', 'Say what I feel, even if it is little.')],
    [o('Busqué a alguien solo para llenarme', 'I sought someone only to fill myself'), o('Preguntar cómo está, y quedarme a oír.', 'Ask how they are, and stay to listen.')]] },
  { n: o('No mentir', 'Not lying'), g: '<path d="M5 6.500h14v9h-7l-4 4v-4H5z"/><path d="M9 11h6"/>', h: [
    [o('Dije que sí, y era no', 'I said yes, and it was no'), o('Decir un no amable, a tiempo.', 'Say a kind no, in time.')],
    [o('Callé algo importante', 'I kept something important quiet'), o('Decirlo hoy, con cuidado.', 'Say it today, with care.')],
    [o('Me conté un cuento', 'I told myself a story'), o('Mirar lo que hay, sin adornos.', 'Look at what is there, unadorned.')]] },
  { n: o('No nublarse', 'Not clouding'), g: '<path d="M6.500 16.500h10a3.500 3.500 0 0 0 .3-7A5 5 0 0 0 7.300 9a3.800 3.800 0 0 0-.8 7.500zM4 20h16"/>', h: [
    [o('Me escondí en la pantalla', 'I hid in the screen'), o('Tres alientos antes de encenderla.', 'Three breaths before turning it on.')],
    [o('Consumí para no sentir', 'I consumed so as not to feel'), o('Quedarme un minuto con lo que siento.', 'Stay one minute with what I feel.')],
    [o('Enredé a alguien', 'I muddled someone'), o('Decirlo simple, y dejar elegir.', 'Say it plainly, and let them choose.')]] },
  { n: o('No acusar', 'Not accusing'), g: '<path d="M4 12c2.500-4 5-6 8-6s5.500 2 8 6c-2.500 4-5 6-8 6s-5.500-2-8-6z"/><circle cx="12" cy="12" r="2.500"/>', h: [
    [o('Hablé mal de quien no estaba', 'I ran down someone who was absent'), o('Hablar como si estuviera aquí.', 'Speak as if they were here.')],
    [o('Reduje a alguien a su error', 'I reduced someone to their mistake'), o('Recordar algo bueno de esa persona.', 'Remember something good about them.')],
    [o('Disfruté un rumor', 'I enjoyed a rumor'), o('Que el rumor termine en mí.', 'Let the rumor end with me.')]] },
  { n: o('No subirse', 'Not climbing over'), g: '<path d="M4 19h16M7 19v-5h4v5M13 19v-5h4v5"/><path d="M8 8h8"/>', h: [
    [o('Me comparé para ganar', 'I compared myself to win'), o('Alegrarme por lo que hizo otro.', 'Be glad for what another did.')],
    [o('Me quedé con el mérito', 'I kept the credit'), o('Nombrar a quien ayudó.', 'Name the one who helped.')],
    [o('Corregí para lucirme', 'I corrected to show off'), o('Preguntar antes de corregir.', 'Ask before correcting.')]] },
  { n: o('No guardarse', 'Not holding back'), g: '<path d="M12 20V9M7.500 13L12 8.500l4.500 4.500M5 5h14"/>', h: [
    [o('Pude ayudar, y callé', 'I could have helped, and kept silent'), o('Ofrecer una ayuda pequeña.', 'Offer one small help.')],
    [o('No di las gracias', 'I did not say thank you'), o('Dar las gracias hoy.', 'Say thank you today.')],
    [o('Escondí lo que sé', 'I hid what I know'), o('Enseñar una cosa a alguien.', 'Teach someone one thing.')]] },
  { n: o('No arder', 'Not burning'), g: '<path d="M12 21c-4 0-6.500-2.700-6.500-6.200C5.500 10.500 10 9 10.500 3c4 2.500 8 6.500 8 11.500 0 3.800-2.500 6.500-6.500 6.500z"/>', h: [
    [o('Contesté ardiendo', 'I answered while burning'), o('Un aliento entero antes de contestar.', 'One whole breath before answering.')],
    [o('Llevé la cuenta', 'I kept score'), o('Soltar una cuenta vieja.', 'Let go of one old score.')],
    [o('Castigué con silencio', 'I punished with silence'), o('Decir qué me dolió, sin atacar.', 'Say what hurt me, without attacking.')]] },
  { n: o('No dar la espalda', 'Not turning away'), g: '<path d="M12 4l2.200 4.800L19 11l-4.800 2.200L12 18l-2.200-4.800L5 11l4.800-2.200zM5 20.500h14"/>', h: [
    [o('Me di por perdido', 'I gave up on myself'), o('Sentarme hoy, aunque sea un aliento.', 'Sit today, even for one breath.')],
    [o('Desprecié una enseñanza', 'I scorned a teaching'), o('Oírla otra vez, con curiosidad.', 'Hear it again, with curiosity.')],
    [o('Me alejé de los míos', 'I drifted from my people'), o('Volver a llamar.', 'Call them again.')]] },
];

/* CITAS textuales. Solo se muestran en el idioma en que se comprobaron. */
const CZ = 'Robert Aitken, «Emprendiendo el camino del Zen», cap. 1. Trad. Carmen Monske (Kolima, 2016)';
export const CITAS = {
  perdono: { es: ['Si te maldices a ti mismo, estás retardando tu práctica.', CZ] },
  presente: { es: ['Cuando pierdes la cuenta (¡no si la pierdes!) y notas al fin que la has perdido, vuelve al «uno» y comienza otra vez.', CZ] },
  prometo: { es: ['Sólo si registras el error y decides hacerlo mejor la próxima vez, estarás listo para practicar.', CZ] },
  inicio: { en: ['Without the precepts as guidelines, Zen Buddhism tends to become a hobby, made to fit the needs of the ego.', 'Robert Aitken, The Mind of Clover (1984)'] },
  1: { es: ['…la ausencia de matar y robar es la condición misma de la misericordia y la caridad.', 'Robert Aitken, «La mente de trébol», cap. 1. Trad. Carmen Monske (Kolima, 2016)'], en: ['In the realm of the unattainable dharma, not having thoughts of gaining is called the Precept of Not Stealing.', 'Attributed to Bodhidharma, in Robert Aitken, The Mind of Clover (1984)'] },
};

export const TB = {
  tit: o('Los diez preceptos', 'The ten precepts'), sub: o('No se leen: se practican. Toca uno.', 'Not for reading: for practice. Touch one.'), boton: o('La gran biblioteca · L', 'The great library · L'), estudiar: o('Practicar', 'Practice'),
  donde: o('¿Lo reconoces en ti?', 'Do you recognize it in yourself?'), ir: o('Ir allá', 'Go there'), atras: o('Atrás', 'Back'), cerrar: o('Volver al mundo', 'Back to the world'), sigue: o('Toca el círculo', 'Touch the circle'),
  pasos: [o('Lo veo.', 'I see it.'), o('Me perdono.', 'I forgive myself.'), o('Vuelvo al presente.', 'I return to the present.'), o('Me prometo no volver a hacerlo.', 'I promise not to do it again.'), o('Y vuelvo.', 'And I return.')],
  ver: o('Sin castigo. Verlo ya es volver.', 'No punishment. To see it is already to return.'), soplo: o('Un aliento, entero.', 'One breath, whole.'), repara: o('Si algo se puede reparar, lo reparo. Si vuelve a pasar, vuelvo a empezar.', 'If something can be mended, I mend it. If it happens again, I begin again.'),
  maestro: o('Seguir con un maestro', 'Continue with a teacher'), otro: o('Otro precepto', 'Another precept'),
  mTit: o('Cara a cara', 'Face to face'), mSub: o('Esto es apenas una puerta. La práctica crece al lado de alguien.', 'This is only a door. Practice grows beside someone.'),
  nota: o('Las citas llevan su libro. Lo demás son palabras de este mundo; ningún maestro las ha revisado. Lo que reconoces aquí no se guarda ni se envía.', 'Quotations name their book. The rest is this world’s own wording; no teacher has reviewed it. What you recognize here is neither stored nor sent.'),
};

/* PUERTAS: solo directorios y grupos comprobados en las páginas de sus propias organizaciones (30-dic-2026) */
export const PUERTAS = [
  { t: o('Zen', 'Zen'), c: 'var(--z)', l: [
    ['Zen Montañas y Mar', o('Chile. Guía: Daniel Terragno Roshi', 'Chile. Guided by Daniel Terragno Roshi'), 'https://www.zenmontanasymar.org/'],
    ['Diamond Sangha', o('Otros países: los centros del linaje de Robert Aitken', 'Other countries: centers in Robert Aitken’s lineage'), 'https://diamondsangha.org/resources-2/links/']] },
  { t: o('Aikido', 'Aikido'), c: 'var(--a)', l: [
    ['Aikido Seibukan Chile', o('Linaje de Gérard Blaize: Santiago, Puerto Varas y Temuco', 'Lineage of Gérard Blaize: Santiago, Puerto Varas and Temuco'), 'https://www.aikidoseibukan.cl/profesores-y-dojos'],
    ['Gérard Blaize', o('París', 'Paris'), 'https://gerardblaize-aikido.fr/'],
    ['Aikikai Hombu Dojo', o('Otros linajes: organizaciones de cada país', 'Other lineages: organizations in each country'), 'https://aikikai.or.jp/eng/about/overseasorganization/']] },
];

// The Letter Bag — a small, complete sample pack. Copy this folder to start your own.
// D is this pack's helper: D.on, D.voyage, D.chatter, D.enc, D.event, D.defaults, D.data, D.merge, D.card.

// 1) Save fields: give every new field a default. Old saves get it filled in on load.
D.defaults(() => ({ bags: 0 }));

// 2) A mission: a short voyage in the Captain's notebook. 'visit' voyages finish themselves when you anchor there.
D.voyage(() => {
  const to = PORTS.find(p => p.id === 'portroyal' && p.id !== G.port) || PORTS.find(p => p.id === 'charlestown' && p.id !== G.port);
  if (!to) return null;
  return { k: 'visit', port: to.id, t: `Carry the letter bag to ${to.n}`, why: 'A merchant asks you to take a sealed bag of letters. Ship captains were paid a small fee for each letter they carried.', r: 60 };
});
D.on('portEnter', id => { const v = G.goals && G.goals.list.find(x => x.dlc === D.id && x.port === id); if (v) D.data().bags++; });

// 3) Dialogue: lines spoken by an officer (role: qm, bosun, gunner, surgeon, carpenter, pilot). Optional from/to dates [y, m, d].
D.chatter([
  { role: 'qm', t: 'A letter from Bristol takes six weeks if the wind is kind, and three months if it is not.' },
  { role: 'bosun', t: 'My sister writes every spring. I have had two of her letters in five years.' },
  { role: 'surgeon', t: 'Wrap letters in oilcloth, lads. Salt water turns ink to a grey smear.' }
]);

// 4) An Encyclopedia entry: [category, title, html]. Keep true history true and say what you do not know.
D.enc('Life at Sea', 'Letters across the sea', '<p>In 1718 there was <b>no regular mail ship</b> to the West Indies. A government packet service from Falmouth had run from <b>1702</b>, but it lost ships to French privateers and ended around <b>1711</b>.</p><p>After that, letters went in any ship heading the right way. The captain kept them in a bag and was paid a small fee per letter on arrival. News of peace, war or a pardon could take two or three months to cross.</p>');

// 5) A dated event: shown once, on or after the day, when no window is open.
D.event({ key: 'firstLetter', day: [1718, 4, 1], kick: 'A letter for the crew', title: 'News from home',
  html: '<p>A trading sloop hails you and passes across a damp packet. Inside, your quartermaster finds a letter from his mother, written last <b>November</b>.</p><p class="sm">Letters were often months old when they arrived — people learned of births and deaths long after.</p>' });

// Existing characters (anime, films, games, comics) belong to their creators: the desk draws ORIGINAL characters only.
// A request that names one is stopped with a clear message so the owner can describe an original hero instead.
const NAMES = ['goku', 'vegeta', 'gohan', 'naruto', 'sasuke', 'kakashi', 'luffy', 'zoro', 'sanji', 'ichigo', 'eren', 'levi', 'tanjiro', 'nezuko', 'deku', 'bakugo', 'all might', 'saitama', 'gojo', 'itadori', 'sukuna', 'pikachu', 'ash ketchum', 'doraemon', 'shinchan', 'sailor moon', 'astro boy', 'light yagami', 'mikasa', 'edward elric', 'killua', 'gon freecss', 'spider-man', 'spiderman', 'superman', 'batman', 'iron man', 'ironman', 'captain america', 'thor', 'hulk', 'black panther', 'wonder woman', 'joker', 'mario', 'luigi', 'sonic', 'link from zelda', 'kratos', 'mickey mouse', 'donald duck', 'elsa', 'simba', 'shrek', 'woody', 'buzz lightyear', 'spongebob', 'homer simpson', 'darth vader', 'yoda', 'harry potter', 'jack sparrow', 'john wick', 'ben 10', 'tom and jerry', 'bugs bunny', 'minion', 'hello kitty', 'peppa pig', 'ultraman', 'power rangers', 'transformers', 'optimus prime', 'dragon ball', 'one piece', 'jujutsu kaisen', 'demon slayer', 'attack on titan', 'my hero academia', 'bleach', 'pokemon', 'pokémon'];
const re = new RegExp('(^|[^a-z])(' + NAMES.map(n => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/[ -]/g, '[\\s-]*')).join('|') + ')($|[^a-z])', 'i');
function find(text) { const m = re.exec(String(text || '')); return m ? m[2].trim() : ''; }
function check(text, what = 'text') {
  const n = find(text); if (!n) return;
  throw new Error(`“${n}” is an existing character that belongs to someone else, so the desk cannot draw it (${what}). Describe an ORIGINAL hero instead, for example “a confident young hero with a red scarf and a lightning-bolt belt”. The desk will draw that character with the same kind of energy and style, in your commercial.`);
}
const reG = new RegExp(re.source, 'gi');
const scrub = t => String(t || '').replace(reG, (m, a, n, z) => (a || '') + 'a famous franchise' + (z || ''));   // trending topics may name one: the story only keeps the situation
module.exports = { find, check, scrub };

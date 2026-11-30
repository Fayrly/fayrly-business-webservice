export const HERO_WORDS = ['Seru', 'Beragam', 'Berkesan', 'Mudah'];

const DECORATION_ASSETS = [
  '/assets/decorations/poster-01.jpeg',
  '/assets/decorations/poster-02.jpeg',
  '/assets/decorations/poster-03.jpeg',
  '/assets/decorations/poster-04.webp',
];

export const HERO_POSTERS = [
  { src: DECORATION_ASSETS[0], x: '5%', y: '11%', size: 'clamp(110px, 12vw, 180px)', tilt: '-8deg', delay: '0ms' },
  { src: DECORATION_ASSETS[1], x: '20%', y: '-10%', size: 'clamp(112px, 12vw, 184px)', tilt: '5deg', delay: '60ms' },
  { src: DECORATION_ASSETS[2], x: '39%', y: '-16%', size: 'clamp(118px, 13vw, 194px)', tilt: '-3deg', delay: '120ms' },
  { src: DECORATION_ASSETS[3], x: '59%', y: '-13%', size: 'clamp(112px, 12vw, 184px)', tilt: '4deg', delay: '180ms' },
  { src: DECORATION_ASSETS[0], x: '82%', y: '7%', size: 'clamp(110px, 12vw, 180px)', tilt: '7deg', delay: '240ms' },
  { src: DECORATION_ASSETS[2], x: '91%', y: '35%', size: 'clamp(108px, 11vw, 172px)', tilt: '6deg', delay: '300ms' },
  { src: DECORATION_ASSETS[3], x: '3%', y: '43%', size: 'clamp(108px, 11vw, 174px)', tilt: '5deg', delay: '360ms' },
  { src: DECORATION_ASSETS[1], x: '11%', y: '67%', size: 'clamp(112px, 12vw, 184px)', tilt: '-6deg', delay: '420ms' },
  { src: DECORATION_ASSETS[0], x: '73%', y: '64%', size: 'clamp(112px, 12vw, 184px)', tilt: '-5deg', delay: '480ms' },
  { src: DECORATION_ASSETS[3], x: '88%', y: '67%', size: 'clamp(106px, 11vw, 170px)', tilt: '7deg', delay: '540ms' },
  { src: DECORATION_ASSETS[2], x: '-4%', y: '25%', size: 'clamp(92px, 9vw, 138px)', tilt: '8deg', delay: '600ms' },
  { src: DECORATION_ASSETS[1], x: '27%', y: '19%', size: 'clamp(92px, 9vw, 138px)', tilt: '-5deg', delay: '660ms' },
  { src: DECORATION_ASSETS[3], x: '69%', y: '18%', size: 'clamp(94px, 9vw, 142px)', tilt: '6deg', delay: '720ms' },
  { src: DECORATION_ASSETS[0], x: '96%', y: '17%', size: 'clamp(92px, 9vw, 138px)', tilt: '-7deg', delay: '780ms' },
  { src: DECORATION_ASSETS[2], x: '-3%', y: '69%', size: 'clamp(98px, 10vw, 150px)', tilt: '-6deg', delay: '840ms' },
  { src: DECORATION_ASSETS[1], x: '31%', y: '78%', size: 'clamp(94px, 9vw, 142px)', tilt: '5deg', delay: '900ms' },
  { src: DECORATION_ASSETS[3], x: '54%', y: '75%', size: 'clamp(92px, 9vw, 140px)', tilt: '-4deg', delay: '960ms' },
  { src: DECORATION_ASSETS[0], x: '97%', y: '49%', size: 'clamp(94px, 9vw, 142px)', tilt: '7deg', delay: '1020ms' },
].map((poster, index) => ({ ...poster, index }));

export const CITIES = ['Jakarta', 'Bandung', 'Bali', 'Surabaya'];

export const CONCERT_MOMENTS = [
  { image: '/assets/moments/concert-crowd.jpg', title: 'Konser indoor — riuh penonton dari barisan belakang' },
  { image: '/assets/moments/marathon-city.jpg', title: 'City marathon — ribuan pelari ambil alih jalan kota' },
  { image: '/assets/moments/festival-lights.jpg', title: 'Festival malam — beam light dan tangan penonton' },
  { image: '/assets/moments/race-bibs.jpg', title: 'Race day — nomor dada terpasang, kaki nggak berhenti' },
  { image: '/assets/moments/stage-mics.jpg', title: 'Soundcheck — mic dan gitar sebelum pintu dibuka' },
  { image: '/assets/moments/park-run.jpg', title: 'Fun run komunitas — lari santai bareng tetangga' },
  { image: '/assets/moments/festival-stage.jpg', title: 'Panggung utama festival saat senja' },
  { image: '/assets/moments/festival-bokeh.jpg', title: 'Encore — bokeh lampu dan singalong terakhir' },
];

export const POPULAR_EVENTS = [
  { title: 'Poker Night: A Friendly Table for Curious Minds', date: 'Saturday, 6:00 PM', theme: 'popular-poker', label: 'POKER NIGHT', note: 'GOOD HANDS · GOOD COMPANY' },
  { title: 'The Reading Room: Bring a Book, Find a Friend', date: 'Dec 12, 11:00 AM', theme: 'popular-reading', label: 'THE READING ROOM', note: 'A LITTLE SPACE TO GET LOST' },
];

export const SHOWCASE_EVENTS = [
  { title: 'Kajian Khulashah', organizer: 'Majelis Ilmu', visitors: 's/d 2.000 orang', type: 'Religi & Spiritualitas', image: '/assets/decorations/poster-01.jpeg', color: '#34312f' },
  { title: 'Life Is a Dance Tour', organizer: 'SHINE', visitors: 's/d 8.000 orang', type: 'Musik', image: '/assets/decorations/poster-02.jpeg', color: '#d8b357' },
  { title: 'Konser Maher Zain', organizer: 'INTERNUSA', visitors: 's/d 5.000 orang', type: 'Religi & Spiritualitas', image: '/assets/decorations/poster-03.jpeg', color: '#28694f' },
  { title: 'Stand Up Comedy', organizer: 'Pandji', visitors: 's/d 10.000 orang', type: 'Komedi & Pertunjukan', image: '/assets/decorations/poster-04.webp', color: '#c9974a' },
  { title: 'Festival Komunitas', organizer: 'Fayrly', visitors: 's/d 10.000 orang', type: 'Komunitas & Sosial', image: '/assets/decorations/poster-01.jpeg', color: '#1470b8' },
];

export const UPCOMING_MAJOR_EVENTS = [
  { mark: 'F', name: 'Future Makers Summit', date: 'Nov 28 – Nov 29', city: 'Jakarta', tone: 'major-violet' },
  { mark: 'O', name: 'Open Source Weekend', date: 'Nov 28 – Nov 29', city: 'Bandung', tone: 'major-yellow' },
  { mark: 'N', name: 'New Ideas Festival', date: 'Nov 30 – Dec 4', city: 'Bali', tone: 'major-blue' },
  { mark: 'C', name: 'Common Ground Forum', date: 'Nov 30 – Dec 3', city: 'Surabaya', tone: 'major-green' },
];

export const COMMUNITIES = [
  { mark: 'R', name: 'Reading Rhythms', description: 'A reading party for curious people, good books, and better conversations.', tone: 'community-rose' },
  { mark: 'B', name: 'Build Club', description: 'An open table for makers turning early ideas into useful things.', tone: 'community-blue' },
  { mark: 'S', name: 'Southside Commons', description: 'A home for thoughtful technologists, neighbors, and new projects.', tone: 'community-cream' },
  { mark: 'D', name: 'Design Buddies', description: 'Creative meetups, shared practice, and generous feedback for all.', tone: 'community-pink' },
  { mark: 'O', name: 'Orbit Society', description: 'People and gatherings for anyone curious about what comes next.', tone: 'community-lilac' },
  { mark: 'M', name: 'Mindful Monday', description: 'Small rituals and friendly company for a more grounded week.', tone: 'community-mint' },
];

export const ORGANIZERS = [
  { name: 'Pestapora', image: 'pestapora.png', width: 1055, height: 220, compact: false },
  { name: 'Logo organizer dengan monogram', image: 'organizer-05.png', width: 420, height: 466, compact: true },
  { name: 'Zodiac', image: 'zodiac.png', width: 1183, height: 247, compact: false },
  { name: 'Logo organizer dengan simbol lingkaran', image: 'organizer-06.png', width: 800, height: 718, compact: true },
  { name: 'Ancol', image: 'ancol.png', width: 1000, height: 325, compact: false },
  { name: 'The Sounds Project', image: 'the-sounds-project.png', width: 631, height: 335, compact: false },
];

export const CATEGORIES = [
  { label: 'Family', icon: 'house-heart', tone: 'category-purple' },
  { label: 'Books', icon: 'book-open', tone: 'category-yellow' },
  { label: 'Games', icon: 'dice-5', tone: 'category-orange' },
  { label: 'Tech', icon: 'laptop-minimal', tone: 'category-blue' },
  { label: 'Food & Drink', icon: 'soup', tone: 'category-orange' },
  { label: 'AI', icon: 'brain', tone: 'category-pink' },
  { label: 'Running', icon: 'person-standing', tone: 'category-green' },
  { label: 'Arts & Culture', icon: 'palette', tone: 'category-olive' },
  { label: 'Climate', icon: 'earth', tone: 'category-green' },
  { label: 'Fitness', icon: 'dumbbell', tone: 'category-cyan' },
  { label: 'Wellness', icon: 'flower-2', tone: 'category-teal' },
  { label: 'Crypto', icon: 'bitcoin', tone: 'category-purple' },
];

export const FOOTER_LINKS = [
  { label: 'Discover', href: '#popular' },
  { label: 'Pricing', href: '#upcoming' },
  { label: 'App', href: '#closing' },
  { label: 'Help', href: 'mailto:hello@example.test' },
];

export const LEGAL_LINKS = [
  { label: 'Terms', href: '#footer' },
  { label: 'Privacy', href: '#footer' },
  { label: 'Security', href: '#footer' },
  { label: 'DMCA', href: '#footer' },
];

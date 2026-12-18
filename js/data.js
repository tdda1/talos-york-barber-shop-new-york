/* York Barber Shop · site content and booking rules
   Everything the services, the booking form and the staff area show comes from here.
   To change a text, a service, the hours or a phone number, edit only this file. */
window.YORK = {
  brand: 'York Barber Shop',
  since: 1928,
  address: { street: '981 Lexington Ave.', city: 'New York', state: 'NY', zip: '10021', area: 'Upper East Side' },
  geo: { lat: 40.7695258, lng: -73.9626991 },
  map: 'https://www.google.com/maps/place/York+Barber+Shop/@40.7695258,-73.9626991,17z',
  phones: [
    { text: '(212) 988-6136', tel: '+12129886136' },   // main line
    { text: '(212) 650-1953', tel: '+12126501953' }    // second line
  ],
  email: 'yorkbarbers@yahoo.com',
  instagram: { handle: '@yorkbarbershop', url: 'https://www.instagram.com/yorkbarbershop/' },

  /* Booking rules. Every day and time is New York time. */
  timeZone: 'America/New_York',
  // 0 = Sunday … 6 = Saturday: [opens, closes], 24-hour clock
  hours: {
    0: ['09:00', '17:00'],
    1: ['08:00', '19:00'], 2: ['08:00', '19:00'], 3: ['08:00', '19:00'], 4: ['08:00', '19:00'], 5: ['08:00', '19:00'],
    6: ['08:00', '18:00']
  },
  slotMinutes: 30,      // the time grid
  leadMinutes: 30,      // the first time offered is at least this far from now
  daysAhead: 14,        // how many open days the form offers
  chairsPerSlot: 1,     // bookings accepted at the same time (to set with the shop)
  closed: [],           // dates the shop is closed, 'YYYY-MM-DD' (the shop fills this in)
  storageKey: 'york-demo-bookings-v1',

  chapters: [
    {
      id: 'packages', name: 'Packages',
      phrase: 'The cut and the shave, <em>together</em>.',
      text: 'Combinations built around the haircut and the straight razor. Call the shop to tailor yours.',
      cover: 'pacotes', coverAlt: 'Shaving brush and straight razor in a leather case'
    },
    {
      id: 'haircuts', name: 'Haircuts',
      phrase: 'Traditional, or <em>contemporary</em>.',
      text: 'Traditional haircuts, as well as contemporary and trendy styles, with a shampoo, a rinse or both.',
      cover: 'cortes', coverAlt: 'Black leather barber chair on a checkered floor'
    },
    {
      id: 'shaves', name: 'Shaves',
      phrase: 'The straight razor, the <em>old-fashioned</em> way.',
      text: 'Straight-razor shaves with soothing hot towels, creams and a facial massage.',
      cover: 'barbas', coverAlt: 'Straight razor resting on a striped wooden counter'
    }
  ],

  /* price: null means the shop quotes it in person (the current site lists no prices) */
  services: [
    { id: 'dear-frankie', name: 'Dear Frankie', chapter: 'packages', photo: 'pacotes', price: null,
      desc: 'A tribute to Frank Sinatra, an icon of men’s grooming: a high-end shave and haircut, the service a gentleman needs to look sharp.',
      points: ['Haircut and shave in one visit', 'In tribute to Frank Sinatra', 'A variety of combinations'] },
    { id: 'like-a-king', name: 'Like a King', chapter: 'packages', photo: 'hero-escuro', price: null,
      desc: 'For the end of a tough week: a few extra services for a true royal treatment.',
      points: ['Relaxing head and shoulders massage', 'Men’s hair coloring', 'Refreshing hair wash'] },

    { id: 'hair-cut', name: 'Hair Cut', chapter: 'haircuts', photo: 'cortes', price: null,
      desc: 'The haircut on its own, traditional or contemporary.',
      points: ['Traditional styles', 'Contemporary and trendy styles', 'The simplest way in'] },
    { id: 'hair-cut-shampoo', name: 'Hair Cut with Shampoo', chapter: 'haircuts', photo: 'ferramentas', price: null,
      desc: 'The haircut, with a shampoo.',
      points: ['The haircut', 'A shampoo', 'Traditional or contemporary'] },
    { id: 'hair-cut-rinse', name: 'Hair Cut with Rinse', chapter: 'haircuts', photo: 'cortes', price: null,
      desc: 'The haircut, with a rinse.',
      points: ['The haircut', 'A rinse', 'Traditional or contemporary'] },
    { id: 'hair-cut-shampoo-rinse', name: 'Hair Cut with Shampoo and Rinse', chapter: 'haircuts', photo: 'ferramentas', price: null,
      desc: 'The haircut, with a shampoo and a rinse.',
      points: ['The haircut', 'A shampoo', 'A rinse'] },

    { id: 'original-shave', name: 'Original Shave', chapter: 'shaves', photo: 'barbas', price: null,
      desc: 'An old-fashioned straight-razor shave, the shop’s specialty.',
      points: ['Straight razor', 'Hot towels and creams', 'The old-fashioned way'] },
    { id: 'shave-supreme', name: 'Shave Supreme', chapter: 'shaves', photo: 'navalha', price: null,
      desc: 'One of the shop’s signature shaves. Ask the barber what goes into it, or call before you come.',
      points: ['Signature shave', 'Straight razor', 'Details at the shop'] },
    { id: 'shave-divine', name: 'Shave Divine', chapter: 'shaves', photo: 'espuma', price: null,
      desc: 'The other signature shave of the house. The barber walks you through it in the chair.',
      points: ['Signature shave', 'Straight razor', 'Details at the shop'] },
    { id: 'beard-trim-and-shave', name: 'Beard Trim and Shave', chapter: 'shaves', photo: 'hero-claro', price: null,
      desc: 'The beard trimmed, then a straight-razor shave.',
      points: ['Beard trim', 'Straight-razor shave', 'In one sitting'] },
    { id: 'neck-shave', name: 'Neck Shave', chapter: 'shaves', photo: 'navalha', price: null,
      desc: 'A clean neckline, done with the straight razor.',
      points: ['The neckline', 'Straight razor', 'Ask to add it to a cut'] },
    { id: 'head-shave', name: 'Head Shave', chapter: 'shaves', photo: 'barbas', price: null,
      desc: 'The whole head, shaved smooth with the straight razor.',
      points: ['Full head', 'Straight razor', 'Smooth finish'] }
  ],

  products: ['Jack Black', 'Salerm', 'Proraso', 'Prospectors'],

  /* photo sets in assets/fotos: name-<width>.webp, 4:5 */
  photos: {
    'pacotes': [800, 1600], 'cortes': [800, 1600], 'barbas': [800, 1600], 'ferramentas': [800, 1600],
    'navalha': [800, 1600], 'espuma': [800, 1600], 'hero-claro': [800, 1200, 2000], 'hero-escuro': [800, 1200, 2000]
  },
  photoAlt: {
    'pacotes': 'Shaving brush and straight razor in a leather case',
    'cortes': 'Black leather barber chair on a checkered floor',
    'barbas': 'Straight razor resting on a striped wooden counter',
    'ferramentas': 'Scissors, combs and brushes on a barber’s mat',
    'navalha': 'Open straight razor on a striped wooden counter',
    'espuma': 'Shaving bowl full of lather, with brush and razor',
    'hero-claro': 'Straight razor, shaving brush and mug',
    'hero-escuro': 'Shaving brush in front of a spinning barber pole'
  }
};

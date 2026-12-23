/* =====================================================================
   RAM MANDIR WEDDING INVITATION — EDIT THIS FILE TO CHANGE THE DETAILS
   =====================================================================
   Everything the guests read comes from here: the names, the family
   wording, the ceremonies, the venue, the gallery and the RSVP.
   Edit the values, save, and reload index.html. No build step and no
   server is needed; the file also works when index.html is opened
   straight from a folder.

   Rules of thumb
   - Keep the quotes around text. Use \' inside single-quoted text, or
     wrap the text in double quotes instead.
   - Dates and times are ISO strings WITH their UTC offset, for example
     '2027-02-21T18:00:00+05:30' is 6:00 PM in India (IST, +05:30).
     Guest-facing dates are then formatted in `timeZone` below.
   - Every event needs a unique `id`. The countdown and the RSVP choices
     refer to events by that id, so keep the ids stable when you edit.
   - To leave something out, set it to null or an empty string.
   ===================================================================== */
window.INVITATION_CONFIG = {

  /* Browser tab title, link description, theme colour of the address bar. */
  page: {
    title: 'Shivani weds Mohit · Ram Mandir Classic',
    description: 'Join Shivani and Mohit for their wedding celebrations. Explore the ceremonies and venue details.',
    themeColor: '#fff0e1'
  },

  /* Time zone used to display every date and time on the page. */
  timeZone: 'Asia/Kolkata',

  /* The cover: large animated names. Long names shrink to fit automatically. */
  couple: {
    first: 'Shivani',        // shown first (top)
    second: 'Mohit',         // shown second (bottom)
    joiningWord: 'weds'
  },

  /* Ganesha and the two-line Sanskrit verse above the family wording. */
  invocation: {
    image: 'assets/images/104721d66dd31c8a.webp',
    imageAlt: 'Lord Ganesha',
    lines: [
      'वक्रतुण्ड महाकाय सूर्यकोटि समप्रभ।',
      'निर्विघ्नं कुरु मे देव सर्वकार्येषु सर्वदा॥'
    ],
    lang: 'sa'
  },

  /* The family invitation card. Each array entry is one line.
     order: 'bride-first' shows the bride (and her family lines) above the groom; 'groom-first' the reverse. */
  family: {
    order: 'bride-first',
    blessingsHeading: 'With The Heavenly Blessings From',
    blessings: [
      'Shri Ramji Lal Ji Bansal & Late Smt. Bhagwati Devi'
    ],
    invitationText: [
      'With immense joy and happiness,',
      'the Bansal Family invites you and your family to celebrate the wedding of their beloved daughter'
    ],
    groom: {
      name: 'Mohit',
      lines: [
        'G/S/o. Late Shri Tikam Chand Agarwal & Late Smt. Mali Devi',
        'S/o. Shri Shiv Bhagwan Agarwal & Smt. Santosh Agarwal'
      ]
    },
    joiningWord: 'with',
    bride: {
      name: 'Shivani',
      lines: [
        'G/D/o. Shri Ramji Lal Ji Bansal & Late Smt. Bhagwati Devi',
        'D/o. Shri Keshav Ji Bansal & Smt. Hemlata Bansal'
      ]
    }
  },

  /* The ceremony schedule. Cards appear in this order.
     - start: ISO date-time with offset (required). end: optional, same format, or null.
     - venue: short venue text for the card (each event can have its own).
     - timeSuffix: optional text after the time, e.g. 'onwards'.
     - rsvp: false hides the event from the RSVP choices (default true). */
  schedule: {
    heading: 'A Journey of Celebration',
    subheading: 'Mark Your Calendars, We Can’t Wait to Celebrate'
  },
  events: [
    { id: 'mehndi',        title: 'Mehndi',                  start: '2027-01-21T11:00:00+05:30', end: null, venue: 'Home' },
    { id: 'mayra',         title: 'Mayra',                   start: '2027-01-22T12:00:00+05:30', end: null, venue: 'Badhal Heritage Resort, Jaipur' },
    { id: 'ring-sangeet',  title: 'Ring Ceremony & Sangeet', start: '2027-01-22T16:00:00+05:30', end: null, timeSuffix: 'onwards', venue: 'Badhal Heritage Resort, Jaipur' },
    { id: 'haldi',         title: 'Haldi',                   start: '2027-01-23T10:00:00+05:30', end: null, venue: 'Badhal Heritage Resort, Jaipur' },
    { id: 'wedding',       title: 'Wedding',                 start: '2027-01-23T18:00:00+05:30', end: null, venue: 'Badhal Heritage Resort, Jaipur' },
    { id: 'reception',     title: 'Reception',               start: '2027-01-23T20:00:00+05:30', end: null, venue: 'Badhal Heritage Resort, Jaipur' }
  ],

  /* The timer at the end of the page counts down to this event's start.
     afterStart: 'elapsed' keeps counting upwards under the afterStartHeading,
                 'message' hides the timer and shows afterStartMessage instead. */
  countdown: {
    eventId: 'wedding',
    heading: 'Countdown',
    afterStart: 'elapsed',
    afterStartHeading: 'Time since',
    afterStartMessage: 'The celebrations have begun!'
  },

  /* "Meet the bride & groom" story, the photo wheel and the large portrait. */
  story: {
    heading: ['Meet the', 'BRIDE & GROOM'],
    text: 'Our hearts are full and our smiles wide, we can hardly believe our dreamy eyed teen selves made it here! We’re ready to make memories that last a lifetime, and they’ll be incomplete without you by our side. Come celebrate our love, share our joy, eat till you can’t move and help us make this day a beautiful, laughter-filled blur we’ll never forget!'
  },
  gallery: {
    heading: ['A little glimpse of', 'our forever'],
    /* Photos for the turning arc (any number; they repeat around it). Portrait or square crops work best;
       guests can tap a photo to see it large. */
    photos: [
      { src: 'assets/images/photo-1.jpg', alt: 'Shivani and Mohit' },
      { src: 'assets/images/photo-2.jpg', alt: 'Shivani and Mohit holding hands' },
      { src: 'assets/images/photo-3.jpg', alt: 'Mohit offering Shivani a bouquet' },
      { src: 'assets/images/photo-4.jpg', alt: 'Shivani and Mohit showing their rings' }
    ],
    /* The wide portrait inside the arched frame (about 3:2). */
    portrait: { src: 'assets/images/portrait.jpg', alt: 'Shivani and Mohit' }
  },

  /* Venue block: the map embed, the directions button and the copied address all use these.
     mapQuery is the place Google Maps searches for; leave mapEmbedUrl / directionsUrl empty to
     derive them from mapQuery, or paste your own share links. */
  venue: {
    heading: 'Looking forward to seeing you',
    name: 'Badhal Heritage Resort, Jaipur',
    address: 'Kalwar Road, Near Bassi Nagan Toll Plaza, Jaipur, Rajasthan 303706',
    mapQuery: 'Badhal Heritage Resort, Kalwar Road, Near Bassi Nagan Toll Plaza, Jaipur, Rajasthan 303706',
    mapEmbedUrl: '',
    directionsUrl: 'https://maps.app.goo.gl/ULPsVV1mz4aG9vBWA',
    showMap: true
  },

  /* RSVP. The guest's name, chosen events and party size are turned into a prepared message.
     whatsapp.enabled must be true (after you confirm the number) for the Send via WhatsApp button;
     until then guests get a Copy RSVP message button instead. Number: country code + number, digits only. */
  rsvp: {
    heading: 'Please confirm your presence',
    maxGuests: 50,
    whatsapp: { number: '919819200906', enabled: false },
    eventIds: null,          // null = every event (except those with rsvp: false); or e.g. ['wedding', 'reception']
    messageIntro: 'Hi! I’d like to RSVP for Shivani & Mohit’s wedding.'
  },

  /* Sound. song plays (looping) from the first slide; introSound plays from the tap on the doors.
     Guests switch the song off and on with the round music button. Set song to '' for a silent invitation. */
  music: {
    song: 'assets/audio/song.m4a',
    volume: 1,
    introSound: ''
  },

  /* The sign-off at the very end. names: leave empty to use the couple's names from above.
     Set line or note to '' to leave that line out. */
  closing: {
    line: 'With love',
    names: '',
    note: 'We can’t wait to celebrate with you.'
  },

  /* Share action: set url to the public https address of this invitation once it is hosted.
     Leave empty to hide the Share button. */
  share: {
    url: '',
    title: 'Shivani weds Mohit',
    text: 'You are invited to the wedding of Shivani and Mohit. Open the invitation:'
  }
};

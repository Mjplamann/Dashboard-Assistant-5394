// The four sets of mysteries with scripture, fruits, and meditation prompts.

export const MYSTERY_IDS = ['joyful', 'sorrowful', 'glorious', 'luminous'];

export const mysteries = {
  joyful: {
    id: 'joyful',
    name: 'Joyful Mysteries',
    subtitle: 'The dawn of salvation',
    days: 'Monday & Saturday',
    palette: {
      sky: '#5fb3ff',
      gold: '#ffd97a',
      glow: '#fff5d6',
      deep: '#0e1f3d',
      accent: '#a7d4ff',
    },
    virtues: ['humility', 'charity', 'faith', 'obedience', 'hope'],
    sigil: 'dove',
    decades: [
      {
        name: 'The Annunciation',
        fruit: 'Humility',
        virtue: 'humility',
        scripture: 'Luke 1:26–38',
        verse: '“Behold, I am the handmaid of the Lord; let it be to me according to thy word.”',
        meditation:
          'Mary, a young woman in Nazareth, is greeted by the angel Gabriel. She is told she will bear the Son of God. In her wholehearted yes, the universe quiets.',
        prompts: [
          'What is God asking of you today?',
          'Where do you resist saying yes?',
          'Picture the angel standing before Mary in golden light.',
          'Hear the silence after “fiat.”',
          'Imagine your own room becoming holy ground.',
        ],
        symbols: ['lily', 'wing', 'star'],
      },
      {
        name: 'The Visitation',
        fruit: 'Love of Neighbor',
        virtue: 'charity',
        scripture: 'Luke 1:39–56',
        verse: '“My soul magnifies the Lord, and my spirit rejoices in God my Savior.”',
        meditation:
          'Mary hurries through the hill country to Elizabeth. At her greeting, the unborn John leaps in his mother’s womb. Joy meets joy.',
        prompts: [
          'Who in your life carries Christ to you?',
          'Whom can you go to today?',
          'See the embrace of two mothers, two miracles.',
          'Let your soul magnify the Lord.',
          'What hidden child within you is leaping?',
        ],
        symbols: ['hand', 'mountain', 'sun'],
      },
      {
        name: 'The Nativity',
        fruit: 'Poverty of Spirit',
        virtue: 'faith',
        scripture: 'Luke 2:1–20',
        verse: '“Glory to God in the highest, and on earth peace to those of good will.”',
        meditation:
          'In the stillness of a cave outside Bethlehem, the Word becomes flesh. Straw, breath, starlight. The infinite is laid in a manger.',
        prompts: [
          'Sit in the silence of the stable.',
          'What is your own poverty? Bring it.',
          'Hear the angels in the cold air.',
          'Hold the infant Christ in your hands.',
          'Picture the shepherds running in wonder.',
        ],
        symbols: ['star', 'manger', 'lamb'],
      },
      {
        name: 'The Presentation',
        fruit: 'Obedience',
        virtue: 'obedience',
        scripture: 'Luke 2:22–38',
        verse: '“My eyes have seen thy salvation… a light for revelation.”',
        meditation:
          'In the temple, the old prophet Simeon takes the infant in his arms. A sword, he says to Mary, will pierce your soul also.',
        prompts: [
          'Offer your day to God as Mary offered her son.',
          'Where is the sword in your own life?',
          'Hear Simeon’s ancient eyes weeping with joy.',
          'What gift can you place on the altar today?',
          'Imagine being held by the One you held.',
        ],
        symbols: ['flame', 'sword', 'temple'],
      },
      {
        name: 'The Finding in the Temple',
        fruit: 'Joy in Finding Jesus',
        virtue: 'hope',
        scripture: 'Luke 2:41–52',
        verse: '“Did you not know that I must be about my Father’s business?”',
        meditation:
          'Three days of searching. Three days of dread. And then — there He is, among the teachers, his hands folded, his voice unafraid.',
        prompts: [
          'Where have you been searching for Christ?',
          'Where might you have left Him behind?',
          'Picture Mary’s face when she sees Him.',
          'What temples in your own life hide the Lord?',
          'Three days. Then resurrection of joy.',
        ],
        symbols: ['scroll', 'temple', 'flame'],
      },
    ],
  },

  sorrowful: {
    id: 'sorrowful',
    name: 'Sorrowful Mysteries',
    subtitle: 'The price of love',
    days: 'Tuesday & Friday',
    palette: {
      sky: '#7a4be8',
      gold: '#c44b4b',
      glow: '#f4c2c2',
      deep: '#0b0612',
      accent: '#a16ad4',
    },
    virtues: ['fortitude', 'temperance', 'patience', 'humility', 'charity'],
    sigil: 'cross',
    decades: [
      {
        name: 'The Agony in the Garden',
        fruit: 'Sorrow for Sin',
        virtue: 'fortitude',
        scripture: 'Matthew 26:36–46',
        verse: '“Not my will, but thine, be done.”',
        meditation:
          'Olive trees in the cold dark. Sweat like blood. The cup he does not want. The cup he takes.',
        prompts: [
          'What cup are you being asked to take?',
          'Could you not watch one hour with Him?',
          'Kneel beside Him in the garden.',
          'Where do you betray Him by sleep?',
          'Hear the kiss approaching.',
        ],
        symbols: ['cup', 'olive', 'moon'],
      },
      {
        name: 'The Scourging at the Pillar',
        fruit: 'Purity',
        virtue: 'temperance',
        scripture: 'John 19:1',
        verse: '“By his wounds we are healed.”',
        meditation:
          'They strip Him. They bind Him. The lash falls and falls. Each stripe a sin forgiven, a soul reclaimed.',
        prompts: [
          'What attachment binds you to the pillar?',
          'Offer one hidden purity today.',
          'Stand beside Him; do not look away.',
          'Each wound is a name He whispered.',
          'Where can you accept small suffering with love?',
        ],
        symbols: ['pillar', 'whip', 'crown'],
      },
      {
        name: 'The Crowning with Thorns',
        fruit: 'Courage',
        virtue: 'patience',
        scripture: 'Matthew 27:27–31',
        verse: '“Hail, King of the Jews.”',
        meditation:
          'A crown twisted from thorns. A reed for a scepter. A purple rag for a robe. They mock the King who reigns from a tree.',
        prompts: [
          'Where do you mock Him in your heart?',
          'Crown Him King of one corner of your day.',
          'See His eyes — gentle still — through blood.',
          'Carry one small humiliation for love.',
          'What thorns are you wearing today?',
        ],
        symbols: ['thorns', 'reed', 'robe'],
      },
      {
        name: 'The Carrying of the Cross',
        fruit: 'Patience in Suffering',
        virtue: 'humility',
        scripture: 'John 19:17',
        verse: '“If anyone would come after me, let him take up his cross.”',
        meditation:
          'Up the cobbled street toward Golgotha. He falls. He rises. A stranger named Simon is pressed into the wood.',
        prompts: [
          'What is your cross today? Take it.',
          'Who is your Simon — who helps you carry it?',
          'Wipe His face with Veronica.',
          'Where do you fall? Rise again.',
          'Walk the road one step at a time.',
        ],
        symbols: ['cross', 'cobble', 'veil'],
      },
      {
        name: 'The Crucifixion',
        fruit: 'Self-Denial',
        virtue: 'charity',
        scripture: 'Luke 23:33–46',
        verse: '“Father, into thy hands I commend my spirit.”',
        meditation:
          'Noon. Darkness over the whole land. From the cross he gives us his mother. Then he bows his head. It is finished.',
        prompts: [
          'Stand with Mary at the foot of the cross.',
          'Hear: Behold thy mother.',
          'Receive His final breath as a gift.',
          'What in you must die today, that something may rise?',
          'It is finished. Stay in the silence.',
        ],
        symbols: ['cross', 'sun', 'heart'],
      },
    ],
  },

  glorious: {
    id: 'glorious',
    name: 'Glorious Mysteries',
    subtitle: 'Death undone',
    days: 'Wednesday & Sunday',
    palette: {
      sky: '#ffd76b',
      gold: '#f5e0a3',
      glow: '#fff8df',
      deep: '#1b0f33',
      accent: '#ffba5a',
    },
    virtues: ['faith', 'hope', 'charity', 'wisdom', 'humility'],
    sigil: 'sun',
    decades: [
      {
        name: 'The Resurrection',
        fruit: 'Faith',
        virtue: 'faith',
        scripture: 'Matthew 28:1–10',
        verse: '“He is not here; he is risen, as he said.”',
        meditation:
          'Before dawn on the first day of the week, the stone is rolled away. Death itself has run out of words.',
        prompts: [
          'What in you is being raised today?',
          'Stand at the empty tomb in awe.',
          'Hear your name spoken as Mary heard it.',
          'Roll back one stone you have been guarding.',
          'Run with the women into the light.',
        ],
        symbols: ['sun', 'stone', 'lily'],
      },
      {
        name: 'The Ascension',
        fruit: 'Hope',
        virtue: 'hope',
        scripture: 'Acts 1:6–11',
        verse: '“Why do you stand looking into heaven?”',
        meditation:
          'On the mount of Olives, he lifts his hands in blessing and is taken from their sight. The sky holds his promise.',
        prompts: [
          'What are you being sent to do?',
          'Lift your own hands in blessing.',
          'Trust the promise of his return.',
          'Let go of what you cannot keep.',
          'Look up — then look around.',
        ],
        symbols: ['cloud', 'mountain', 'wing'],
      },
      {
        name: 'The Descent of the Holy Spirit',
        fruit: 'Love of God',
        virtue: 'charity',
        scripture: 'Acts 2:1–13',
        verse: '“And there appeared to them tongues as of fire.”',
        meditation:
          'In a locked upper room, a sound like a great wind. Fire rests above each one. The Church takes its first breath.',
        prompts: [
          'Open the locked rooms in your heart.',
          'What gift of the Spirit is rising in you?',
          'Hear the wind, see the flame.',
          'Speak one true word today.',
          'Receive your own Pentecost.',
        ],
        symbols: ['flame', 'dove', 'wind'],
      },
      {
        name: 'The Assumption of Mary',
        fruit: 'Devotion to Mary',
        virtue: 'wisdom',
        scripture: 'Revelation 12:1',
        verse: '“A great sign appeared in heaven: a woman clothed with the sun.”',
        meditation:
          'Body and soul, Mary is taken into glory. The new Ark is enthroned. The whole heavens lean in.',
        prompts: [
          'Ask Mary to walk with you today.',
          'See her crowned in starlight.',
          'What in your own body can you offer?',
          'Trust that the small are remembered.',
          'Rest in the gaze of the Mother.',
        ],
        symbols: ['star', 'crown', 'rose'],
      },
      {
        name: 'The Coronation',
        fruit: 'Eternal Happiness',
        virtue: 'humility',
        scripture: 'Revelation 12:1',
        verse: '“On her head a crown of twelve stars.”',
        meditation:
          'The Father places the crown. The Son welcomes his mother. The Spirit ignites the heavens. Heaven has a Queen.',
        prompts: [
          'What crown have you been chasing?',
          'Let Mary intercede for one person you love.',
          'See heaven not as far, but as near.',
          'Place your sorrows beneath her mantle.',
          'Glory be to the Father, and to the Son, and to the Holy Spirit.',
        ],
        symbols: ['crown', 'star', 'rose'],
      },
    ],
  },

  luminous: {
    id: 'luminous',
    name: 'Luminous Mysteries',
    subtitle: 'The light of the world',
    days: 'Thursday',
    palette: {
      sky: '#9ad8ff',
      gold: '#ffefb0',
      glow: '#ffffff',
      deep: '#0a1b2e',
      accent: '#6ec5ff',
    },
    virtues: ['faith', 'wisdom', 'charity', 'hope', 'fortitude'],
    sigil: 'flame',
    decades: [
      {
        name: 'The Baptism in the Jordan',
        fruit: 'Openness to the Holy Spirit',
        virtue: 'faith',
        scripture: 'Matthew 3:13–17',
        verse: '“This is my beloved Son, in whom I am well pleased.”',
        meditation:
          'The water of an old river. The dove descending. A voice from the torn-open sky calling him Beloved.',
        prompts: [
          'Hear the Father call you Beloved.',
          'What waters do you need to enter?',
          'Open the sky above your own life.',
          'Let the dove rest on you.',
          'Begin again in clean water.',
        ],
        symbols: ['dove', 'water', 'sun'],
      },
      {
        name: 'The Wedding at Cana',
        fruit: 'To Jesus through Mary',
        virtue: 'wisdom',
        scripture: 'John 2:1–11',
        verse: '“Do whatever he tells you.”',
        meditation:
          'The wine runs out. Mary notices. Six stone jars become a sign. The best is saved for now.',
        prompts: [
          'Where has the wine run out in your life?',
          'Bring your empty jars.',
          'Do whatever he tells you.',
          'Let Mary speak for you.',
          'Taste the new wine.',
        ],
        symbols: ['jar', 'grape', 'star'],
      },
      {
        name: 'The Proclamation of the Kingdom',
        fruit: 'Repentance and Trust',
        virtue: 'charity',
        scripture: 'Mark 1:14–15',
        verse: '“The kingdom of God is at hand; repent and believe.”',
        meditation:
          'Galilee under sun. The blind see. The lame leap. Sinners are forgiven. The kingdom is breaking in.',
        prompts: [
          'What in you is still asleep?',
          'Repent — turn — toward Him.',
          'Forgive one person today.',
          'Believe the good news for yourself.',
          'The kingdom is at hand. Reach.',
        ],
        symbols: ['hand', 'mountain', 'flame'],
      },
      {
        name: 'The Transfiguration',
        fruit: 'Hope of Glory',
        virtue: 'hope',
        scripture: 'Matthew 17:1–8',
        verse: '“His face shone like the sun, and his garments became white as light.”',
        meditation:
          'High on Tabor, he is unveiled. Moses and Elijah stand with him. Peter, dazzled, wants to stay.',
        prompts: [
          'Climb the mountain in stillness.',
          'See His glory beneath His skin.',
          'Listen — listen — to Him.',
          'What tents are you trying to build?',
          'Carry the light back down.',
        ],
        symbols: ['sun', 'mountain', 'flame'],
      },
      {
        name: 'The Institution of the Eucharist',
        fruit: 'Adoration',
        virtue: 'fortitude',
        scripture: 'Luke 22:14–20',
        verse: '“This is my body, given for you.”',
        meditation:
          'An upper room. Bread broken. A cup raised. Love places itself into hands forever.',
        prompts: [
          'Hold the bread of life in your imagination.',
          'Receive Him into your inmost room.',
          'What can you give back, broken and shared?',
          'Adore Him in silence.',
          'Do this in remembrance of Me.',
        ],
        symbols: ['bread', 'cup', 'flame'],
      },
    ],
  },
};

export const mysteryByDay = {
  0: 'glorious', // Sunday
  1: 'joyful', // Monday
  2: 'sorrowful', // Tuesday
  3: 'glorious', // Wednesday
  4: 'luminous', // Thursday
  5: 'sorrowful', // Friday
  6: 'joyful', // Saturday
};

export function todaysMystery() {
  return mysteryByDay[new Date().getDay()];
}

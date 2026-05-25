// Traditional rosary prayers. Text is in the public domain.

export const prayers = {
  signOfTheCross: {
    title: 'Sign of the Cross',
    short: '✠',
    text: 'In the name of the Father, and of the Son, and of the Holy Spirit. Amen.',
    instruction: 'Make the sign of the cross',
  },
  apostlesCreed: {
    title: "The Apostles' Creed",
    short: 'Credo',
    text:
      'I believe in God, the Father almighty, Creator of heaven and earth, ' +
      'and in Jesus Christ, His only Son, our Lord, who was conceived by the Holy Spirit, ' +
      'born of the Virgin Mary, suffered under Pontius Pilate, was crucified, died and was buried; ' +
      'He descended into hell; on the third day He rose again from the dead; ' +
      'He ascended into heaven, and is seated at the right hand of God the Father almighty; ' +
      'from there He will come to judge the living and the dead. ' +
      'I believe in the Holy Spirit, the holy catholic Church, the communion of saints, ' +
      'the forgiveness of sins, the resurrection of the body, and life everlasting. Amen.',
  },
  ourFather: {
    title: 'The Lord’s Prayer',
    short: 'Pater Noster',
    text:
      'Our Father, who art in heaven, hallowed be thy name; thy kingdom come; ' +
      'thy will be done on earth as it is in heaven. Give us this day our daily bread; ' +
      'and forgive us our trespasses as we forgive those who trespass against us; ' +
      'and lead us not into temptation, but deliver us from evil. Amen.',
  },
  hailMary: {
    title: 'Hail Mary',
    short: 'Ave Maria',
    text:
      'Hail Mary, full of grace, the Lord is with thee. ' +
      'Blessed art thou among women, and blessed is the fruit of thy womb, Jesus. ' +
      'Holy Mary, Mother of God, pray for us sinners, now and at the hour of our death. Amen.',
  },
  gloryBe: {
    title: 'Glory Be',
    short: 'Gloria Patri',
    text:
      'Glory be to the Father, and to the Son, and to the Holy Spirit. ' +
      'As it was in the beginning, is now, and ever shall be, world without end. Amen.',
  },
  fatima: {
    title: 'Fatima Prayer',
    short: 'O My Jesus',
    text:
      'O my Jesus, forgive us our sins, save us from the fires of hell, ' +
      'and lead all souls to Heaven, especially those most in need of Thy mercy.',
  },
  hailHolyQueen: {
    title: 'Hail, Holy Queen',
    short: 'Salve Regina',
    text:
      'Hail, Holy Queen, Mother of Mercy, our life, our sweetness, and our hope. ' +
      'To thee do we cry, poor banished children of Eve. To thee do we send up our sighs, ' +
      'mourning and weeping in this valley of tears. Turn then, most gracious advocate, ' +
      'thine eyes of mercy toward us, and after this our exile, show unto us the blessed fruit ' +
      'of thy womb, Jesus. O clement, O loving, O sweet Virgin Mary. Amen.',
  },
  closing: {
    title: 'Closing Prayer',
    short: 'Oremus',
    text:
      'O God, whose only-begotten Son, by His life, death, and resurrection, ' +
      'has purchased for us the rewards of eternal life; grant, we beseech Thee, ' +
      'that meditating upon these mysteries of the most holy Rosary of the Blessed Virgin Mary, ' +
      'we may imitate what they contain and obtain what they promise. Amen.',
  },
};

export const introIntentions = [
  { virtue: 'faith', text: 'For an increase of Faith' },
  { virtue: 'hope', text: 'For an increase of Hope' },
  { virtue: 'charity', text: 'For an increase of Love' },
];

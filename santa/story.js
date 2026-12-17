/* Everything the game says. Edit the words here; nothing else needs to change.
   ♥ is available as a character. Keep lines short: they wrap on their own. */
window.STORY = {
  title: ["VICTOR'S", "SECRET SANTA", "QUEST"],

  arrow: "THIS WAY",

  chest: [
    "You got the DIVOOM MINITOO!",
    "A tiny retro computer, full of pixels. Victor is in love. ♥ ♥ ♥",
    "It also makes an excellent BACKPACK.",
  ],
  gateLocked: "Locked! That treasure chest back there looks important...",
  gateOpen: "The gate is open! Keep going right.",

  intro2: [
    "One of these Secret Santas gave Victor the MiniToo.",
    "Walk up to somebody and pick them. Choose wisely!",
  ],

  // left to right in the line-up
  lineup: ["tatj", "miri", "jules", "naomi", "anina", "aurore", "rahel"],
  winner: "anina",
  people: {
    tatj:   { name: "Tatj",   wrong: "Not Tatj! But what a convincing Santa hat." },
    miri:   { name: "Miri",   wrong: "" },
    jules:  { name: "Jules",  wrong: "Not Jules! Nice poker face, though." },
    naomi:  { name: "Naomi",  wrong: "Not Naomi! Good guess. Still wrong, but good." },
    anina:  { name: "Anina",  wrong: "" },
    aurore: { name: "Aurore", wrong: "Not Aurore! The elves double-checked the list." },
    rahel:  { name: "Rahel",  wrong: "Not Rahel! So close. (Well, not really.)" },
  },
  already: "Still not {name}. Santa checked the list twice.",

  // picking Miri: extra wrong, with love
  miri: {
    ask: "MIRI?! Victor was very, VERY sure about this one...",
    yes: "100% sure", no: "Hmm...",
    stamps: ["WRONG!", "SO WRONG!", "EXTRA WRONG!"],
    after: [
      "Victor was so sure it was Miri that he made a whole animation about it.",
      "He even loaded it onto the MiniToo. Oops.",
      "Miri is innocent! And officially the BEST DECOY of 2026. ♥",
    ],
    trophy: "CONFIDENTLY WRONG",
  },

  thanks: [
    "Thank you, Anina! ♥",
    "Best. Gift. Ever.",
    "The MiniToo has the best spot on Victor's desk.",
    "You made one very big nerd very, very happy.",
    "Sorry for suspecting Miri. (Sorry, Miri!)",
    "You are the best Secret Santa. ♥",
    "Merry Christmas, Anina!",
  ],
};

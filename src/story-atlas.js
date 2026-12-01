// Routes connect existing places; their order is project interpretation, not ancient geography.
// These entries are not claims of dedicated animated tableaux.
export const STORY_ATLAS = {
  "odysseus-nekyia": {
    "regions": [
      "oceanus",
      "persephone-garden",
      "tiresias-precinct",
      "unburied-shore",
      "warriors-meadow"
    ],
    "summaryEn": "Seeking his way home, Odysseus invokes the dead. Elpenor asks for burial; Tiresias offers guidance. Odysseus cannot embrace his mother's shade, and encounters with heroes reveal memory and regret. Homer does not establish a fixed itinerary through every underworld region.",
    "designEn": "Show the invocation, Tiresias and the farewell; the map stops are interpretive, not a canonical route.",
    "beats": "آیین فراخوانی؛ پیشگویی تیرسیاس؛ وداع با سایه‌ها"
  },
  "hermes-procession": {
    "regions": [
      "dream-gates",
      "asphodel"
    ],
    "summaryEn": "After the suitors die, Hermes leads their souls past cosmic boundaries to Asphodel. Their voices resemble bats. This supports collective, hesitant movement rather than a punishment imposed on every shade.",
    "designEn": "Use groups, variable spacing and pauses under Hermes's guidance on the shared world clock.",
    "beats": "گردآوری روان‌ها؛ گذر از مرز؛ رسیدن به آسفودل"
  },
  "heracles-cerberus": {
    "regions": [
      "taenarum",
      "forgetfulness-seats",
      "ascalaphus-orchard",
      "menoetes-pasture",
      "palace",
      "cerberus-gate"
    ],
    "summaryEn": "Heracles enters alive, frees Theseus and moves Ascalaphus's stone. Persephone intervenes in his confrontation with the herdsman. Hades permits him to take Cerberus without weapons; Heracles brings the hound above and returns him.",
    "designEn": "Show Persephone's intervention and the sovereign's permission; retain Cerberus as the guardian in the normal map state.",
    "beats": "ورود و ملاقات زندانیان؛ مداخله و اجازه؛ بردن و بازگرداندن سربروس"
  },
  "chair-forgetfulness": {
    "regions": [
      "palace",
      "forgetfulness-seats",
      "taenarum"
    ],
    "summaryEn": "Theseus and Pirithous seek to abduct Persephone. Hades's apparent hospitality becomes a seat and serpent-like bonds. Heracles later releases Theseus alone; in the Epitome Pirithous remains permanently. The architectural location is a project interpretation.",
    "designEn": "Show the contrasting outcomes through one empty and one occupied seat; never erase visitor progress.",
    "beats": "پذیرایی و گرفتاری؛ ورود هراکلس؛ رهایی تسئوس"
  },
  "alcestis-return": {
    "regions": [
      "night-house",
      "palace",
      "threshold"
    ],
    "summaryEn": "Alcestis dies in place of Admetus and returns to life. In Euripides, Heracles wrestles Death beside her tomb. The Library also records release by Kore and an account involving Heracles and Hades. Keep the alternatives distinct.",
    "designEn": "Stage Euripides' tomb-side episode outside the underworld proper; current map stops supply context, not the tomb's location.",
    "beats": "فداکاری؛ رویارویی با مرگ کنار گور؛ بازگشت و تفاوت روایات"
  },
  "psyche-descent": {
    "regions": [
      "taenarum",
      "charon-dock",
      "cerberus-gate",
      "palace-halls",
      "psyche-descent"
    ],
    "summaryEn": "Psyche follows a tower's instructions through Taenarum, past the ferry and hound, to Proserpina's palace. Two coins and cakes matter for the round trip. Opening the casket causes a deathlike sleep; Cupid rescues her. This is a Latin literary tale, not a universal Greek rite.",
    "designEn": "Stage delivery, opening and rescue; label the Latin tradition and never gate visitor access behind offerings.",
    "beats": "فرود و امانت؛ بازگشت با صندوق؛ خواب و نجات"
  },
  "titan-war": {
    "regions": [
      "tartarus",
      "titan-prison"
    ],
    "summaryEn": "The Hundred-Handers join Zeus after their release and turn the war against the Titans. The cosmic prisoners of Tartarus are distinct from ordinary human dead and human moral punishments.",
    "designEn": "Distinguish the war from imprisonment at the bronze gates; retain the existing guardians and separate punishment tableaux.",
    "beats": "آزادی صد‌دستان؛ پیروزی خدایان؛ حبس تیتان‌ها"
  },
  "plato-judgment": {
    "regions": [
      "judgement",
      "isles-blessed",
      "tartarus"
    ],
    "summaryEn": "In Plato's Gorgias, earlier judgments were distorted by wealth, clothing and rank. The dead soul now stands exposed before the judges at a crossroads leading toward the Isles of the Blessed and Tartarus; Minos settles difficult cases. This is an ethical argument, not a universal map.",
    "designEn": "Stage the contrast between status and the soul, the hearing and the two paths without assigning a moral score to the visitor.",
    "beats": "ظاهر و منزلت؛ داوری روح؛ دوراهی"
  }
};
export const storyAtlasEntry = id => Object.hasOwn(STORY_ATLAS,id) ? STORY_ATLAS[id] : null;
export const atlasStoriesAt = regionId => Object.keys(STORY_ATLAS).filter(id => STORY_ATLAS[id].regions.includes(regionId));
export const pendingStoryEntries = (stories,episodes) => stories.filter(s => !episodes.some(e=>e.storyId===s.id) && storyAtlasEntry(s.id));

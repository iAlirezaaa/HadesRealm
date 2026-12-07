// Routes connect existing places; their order is project interpretation, not ancient geography.
// These links give context, not a canonical ancient itinerary.
// Complete FA/EN accounts live only in mythology/knowledge.json; actual
// performance coverage is derived separately from MYTH_EPISODES.
export const STORY_ATLAS = {
  "odysseus-nekyia": {
    "regions": [
      "oceanus",
      "persephone-garden",
      "tiresias-precinct",
      "unburied-shore",
      "warriors-meadow"
    ]
  },
  "hermes-procession": {
    "regions": [
      "dream-gates",
      "asphodel"
    ]
  },
  "heracles-cerberus": {
    "regions": [
      "taenarum",
      "forgetfulness-seats",
      "ascalaphus-orchard",
      "menoetes-pasture",
      "palace",
      "cerberus-gate"
    ]
  },
  "chair-forgetfulness": {
    "regions": [
      "palace",
      "forgetfulness-seats",
      "taenarum"
    ]
  },
  "alcestis-return": {
    "regions": [
      "night-house",
      "palace",
      "threshold"
    ]
  },
  "psyche-descent": {
    "regions": [
      "taenarum",
      "charon-dock",
      "cerberus-gate",
      "palace-halls",
      "psyche-descent"
    ]
  },
  "titan-war": {
    "regions": [
      "tartarus",
      "titan-prison"
    ]
  },
  "plato-judgment": {
    "regions": [
      "judgement",
      "isles-blessed",
      "tartarus"
    ]
  }
};
export const storyAtlasEntry = id => Object.hasOwn(STORY_ATLAS,id) ? STORY_ATLAS[id] : null;
export const atlasStoriesAt = regionId => Object.keys(STORY_ATLAS).filter(id => STORY_ATLAS[id].regions.includes(regionId));
export const pendingStoryEntries = (stories,episodes) => stories.filter(s => !episodes.some(e=>e.storyId===s.id) && storyAtlasEntry(s.id));

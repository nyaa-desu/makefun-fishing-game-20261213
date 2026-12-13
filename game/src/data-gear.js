// data-gear.js — baits, Wren's tackle upgrades, and Old Tam's orders.
// Every purchase changes the cast, the fight, or what comes to the hook.
export const BAITS = [
  { id:"crumb", name:"Bread Crumb", price:0, blurb:"Free, humble, sprat-approved.", rareBoost:0 },
  { id:"worm", name:"Pier Worm", price:4, blurb:"The honest all-rounder.", rareBoost:0.05 },
  { id:"shrimp", name:"Brine Shrimp", price:9, blurb:"Bass and mackerel can't resist.", rareBoost:0.12 },
  { id:"mussel", name:"Rock Mussel", price:12, blurb:"Deep-water heavyweights only.", rareBoost:0.18 },
  { id:"spinner", name:"Brass Spinner", price:20, blurb:"Flash and flutter for hunters.", rareBoost:0.25 },
  { id:"glow", name:"Glow Lure", price:34, blurb:"A false lantern for the deep dark.", rareBoost:0.45 },
];
export const baitById = (id) => BAITS.find((b) => b.id === id);

// Three upgrade lines, three tiers each: rod (cast + reel), line (tension
// limit), lantern (bite window + rare attraction).
export const GEAR = [
  { id:"rod1", line:"rod", tier:1, name:"Ashwood Rod", price:90,
    blurb:"+18% cast distance, steadier reel.", cast:1.18, reel:1.1 },
  { id:"rod2", line:"rod", tier:2, name:"Split-Cane Rod", price:240,
    blurb:"+38% cast, reel like a winch.", cast:1.38, reel:1.25 },
  { id:"rod3", line:"rod", tier:3, name:"Lamplighter's Rod", price:520,
    blurb:"+60% cast. Mira's grandfather's pride.", cast:1.6, reel:1.45 },
  { id:"line1", line:"line", tier:1, name:"Waxed Linen Line", price:70,
    blurb:"Tension limit +25%.", tension:1.25 },
  { id:"line2", line:"line", tier:2, name:"Silk-Core Line", price:200,
    blurb:"Tension limit +55%, sings before it snaps.", tension:1.55 },
  { id:"line3", line:"line", tier:3, name:"Bell-Wire Line", price:460,
    blurb:"Tension limit +90%. Hold the Leviathan.", tension:1.9 },
  { id:"lamp1", line:"lamp", tier:1, name:"Trimmed Wick", price:60,
    blurb:"Bite window +30%, fish come closer.", bite:1.3, rare:0.1 },
  { id:"lamp2", line:"lamp", tier:2, name:"Storm Lantern", price:180,
    blurb:"Bite window +60%, rares gather.", bite:1.6, rare:0.22 },
  { id:"lamp3", line:"lamp", tier:3, name:"Harbour Beacon", price:420,
    blurb:"Bite window doubled. The deep notices you.", bite:2.0, rare:0.4 },
];
export const gearById = (id) => GEAR.find((g) => g.id === id);

// Old Tam's three standing orders for tonight.
export const QUESTS = [
  { id:"q-sprat", giver:"Old Tam", title:"Supper for the Ferryman",
    text:"Bring me 3 Lantern Sprat — the ferryman pays in lamp oil.",
    need:{ species:"sprat", count:3 }, reward:70 },
  { id:"q-bass", giver:"Old Tam", title:"The Innkeeper's Bass",
    text:"One Gullhollow Bass over 2 kg, and the inn feeds us both.",
    need:{ species:"bass", count:1, minKg:2 }, reward:160 },
  { id:"q-rare", giver:"Wren", title:"Something That Glows",
    text:"Any Rare-or-better fish, alive in the creel. No questions.",
    need:{ minRarity:4, count:1 }, reward:300 },
];

export const LAMP_TAX = 400;   // coins Mira must earn before dawn
export const CASTS_PER_TIDE = 24;

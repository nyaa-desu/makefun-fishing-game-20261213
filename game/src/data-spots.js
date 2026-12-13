// data-spots.js — four fishing spots around Gullhollow. Later spots unlock
// as the night's earnings grow; each has its own depth, wind and mood.
export const SPOTS = [
  { id:"pier", name:"Gullhollow Pier", short:"Pier", unlock:0, depthBias:0,
    wind:[-6,6], blurb:"Lanterns, planks, and sprat under the lamps. Where every tide begins.",
    sky:["#2b3a67","#b85c48","#f2a65a"], sea:["#14586b","#082f3d"], accent:"#ffc46e" },
  { id:"reedbed", name:"Reedbed Shallows", short:"Reedbed", unlock:120, depthBias:-0.4,
    wind:[-3,3], blurb:"Still, shallow, secretive. Bream and the Widow's Koi haunt the reeds.",
    sky:["#24365e","#8a5a63","#e8a06a"], sea:["#175c5e","#0a3338"], accent:"#bfe3a8" },
  { id:"wreck", name:"The Sunken Wreck", short:"Wreck", unlock:320, depthBias:0.7,
    wind:[-9,9], blurb:"The drowned brig's ribs. Deep water, heavy fish, heavier snags.",
    sky:["#141f42","#4a3a63","#9a5a5e"], sea:["#0e4258","#051f2e"], accent:"#9fd8e8" },
  { id:"rocks", name:"Lantern Rocks", short:"Rocks", unlock:560, depthBias:0.4,
    wind:[-12,12], blurb:"Beyond the last lamp, where the Leviathan is said to turn.",
    sky:["#1c2c55","#7a4a5e","#f0b070"], sea:["#12506a","#062a3a"], accent:"#ffd98a" },
];
export const spotById = (id) => SPOTS.find((s) => s.id === id);

// Dawn palette override used by the final phase and the dawn screenshot.
export const DAWN_SKY = ["#3a4a7d", "#c97a6a", "#ffd9a0"];
export const MIDNIGHT_SKY = ["#0a1430", "#1c2c55", "#3a4a7d"];

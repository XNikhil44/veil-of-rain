// Offline comparison. Run with Node 24 from the browser game's repository root.
// node /path/to/stance-benchmark.cjs > stance-results.csv
// Default uses unmodified simulation sources. Only run on a trusted game checkout.
const fs = require("node:fs");
const source = ["valley", "world", "living", "wild", "story", "game", "../forge/moves", "rig"]
    .map(name => fs.readFileSync("src/" + name + ".js", "utf8")).join("\n");
const sim=source;
const {journey, shrines, STEP} = Function("ImageData", sim +
    "\nreturn {journey, shrines, STEP}")(class ImageData {
    constructor(w,h){ this.data = new Uint8ClampedArray(w*h*4); }
});
function run(boss, stance, gap, period, seed) {
    let state = seed;
    const random = () => {
        state = (Math.imul(1664525,state)+1013904223)>>>0;
        return state/4294967296;
    };
    const g = journey(false, null, () => {}, random);
    g.assist = false;
    if (stance === "Stone") g.action("stance");
    const shrine = shrines[boss];
    g.hero.x = shrine.x;
    g.hero.z = shrine.z + gap;
    g.action("use");
    if (g.arena !== shrine || g.life.difficulty !== 1 || g.life.weapon !== 0)
        throw Error("Check scenario setup for this revision");
    let elapsed = 0,attempt = -1;
    const jitter=process.argv.includes('--jitter');
    const react=jitter||process.argv.includes('--react');
    // Reaction noise never consumes guardian RNG. One defensive press per warning.
    let reaction=seed^0x13579;
    function timing(){
      reaction=(Math.imul(1664525,reaction)+1013904223)>>>0;
      return -.04+.24*reaction/4294967296;
    }
    let lead=.092,last=-1;
    for (let i=0; i<90/STEP && g.phase==="fight"; i++) {
        const e=g.foes[0],h=g.hero;
        if(react){
          if(e.wind&&last!==e.turn){last=e.turn;lead=jitter?timing():.092}
          if(e.wind>0&&e.wind<lead&&attempt!==e.turn){attempt=e.turn;g.action(["quake","tackle"].includes(e.move)?"dodge":"guard",{x:1})}
          if(!h.clash&&(h.riposte||e.broken||(!e.wind&&!e.guard&&i%period===0)))g.action("hit");
        }else if (i%period===0) g.action("hit");
        g.step(STEP);
        elapsed++;
    }
    const outcome = g.phase==="finisher" ? "win" : g.phase==="dead" ? "loss" : "timeout";
    return [shrine.name,stance,gap,period,seed,outcome,g.finisher?.style||"",(elapsed*STEP).toFixed(3),g.hero.hp,g.parries].join(",");
}
console.log("arena,stance,start_offset_m,frames_between_attacks,seed,result,finisher,simulation_seconds,hp,parries");
for(const gap of [1.9,2.65])
  for(const period of [30,40])
    for(const stance of ["Reed","Stone"])
      for(let boss=0;boss<5;boss++)
        for(let i=0;i<100;i++)
          console.log(run(boss,stance,gap,period,i*85471+65));

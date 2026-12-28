// The map, world and compass all use metres, with negative Z pointing north.
const shrines=[
  {x:0,z:-15,name:'Cedar Hollow',boss:'The Ash Ronin',kind:'ronin',color:0xc33527,hp:175,
    moves:['cut','quick','heavy','cut'],line:'The first bell carries through the cedars.'},
  {x:-18,z:-16,name:'Foxfire Court',boss:'Lady of Embers',kind:'fox',color:0xf28033,hp:244,
    moves:['rush','quick','quick','cut'],line:'A fox slips between the lanterns.'},
  {x:18,z:-44,name:'Mirror Ford',boss:'The Reed Dancer',kind:'reed',color:0x268d88,hp:275,
    moves:['sweep','quick','rush','cut'],line:'Water ripples around an abandoned blade.'},
  {x:-18,z:-44,name:'Moss Abbey',boss:'The Mountain Monk',kind:'monk',color:0xb99b59,hp:330,
    moves:['heavy','quake','cut','heavy'],line:'The mountain grows still.'},
  {x:0,z:-68,name:'Moonfall',boss:'The Bell Warden',kind:'warden',color:0x995bb3,hp:450,
    moves:['cut','sweep','rush','quick','heavy','quake'],line:'Pale blossoms float down through the rain.'}
];
const bridges=[-26,-53],fords=[-18,0,18];
const crossing=z=>bridges.find(b=>abs(z-b)<=4);
const height=z=>{let b=crossing(z);return b ? .64*(1-((z-b)/4)**2) : 0};
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const charms=[
  {name:'Crane feather',text:'Dodge costs 10 less stamina.',x:17,z:-7},
  {name:'Moonstone',text:'Adds 35 ms to the parry window.',x:-9,z:2},
  {name:'Red fang',text:'Ripostes deal 30 more damage.',x:0,z:-37},
  {name:'Jade knot',text:'Recover stamina 50% faster.',x:-19,z:-64},
  {name:'Dew pearl',text:'A perfect parry restores 10 health.',x:18,z:-65}
];
const springs=[{x:10,z:-16,name:'Firefly Well'},{x:-9,z:-35,name:'Reed Spring'},{x:10,z:-62,name:'Moon Pool'}];
const dojo={x:7,z:1,name:'Practice post'};
const points=[...shrines,...charms,...springs,dojo];
const closest=(p,items)=>items.reduce((a,b)=>!a||dist(p,b)<dist(p,a)?b:a,null);
const bounds={left:-41,right:41,north:-70,south:7};
const woods=[[-7,4],[-7,-6],[17,-8],[-13,5],[21,4],[14,-17],[23,-15],[-12,-16],
  [-7,-18],[-22,-20],[6,-20],[23,-32],[-14,-32],[-6,-43],[6,-38],[12,-45],
  [-23,-46],[3,-47],[-14,-60],[6,-68],[-6,-68],[-7,-59],[14,-64],[23,-69]];
function nextTurn(p,goal){
  if(!goal)return p;
  const rivers=bridges.filter(b=>(goal.z-b)*(p.z-b)<0||Math.abs(p.z-b)<4);
  if(!rivers.length)return goal;
  let river=rivers.sort((a,b)=>Math.abs(a-p.z)-Math.abs(b-p.z))[0];
  let route=fords.map(x=>({x,z:river})).sort((a,b)=>dist(a,p)+dist(a,goal)-dist(b,p)-dist(b,goal))[0];
  if(Math.abs(p.z-river)<=4.03)route.x=closest(p,fords.map(x=>({x,z:river}))).x;
  route.z+=Math.sign(goal.z-river)*(Math.abs(p.x-route.x)<1.4?4.4:-4.6);
  return route;
}

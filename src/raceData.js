// IDs are stable: the renderer, race snapshots and the player's garage use the same order.
export const drivers = [
  ['Turbo Betty','Street racing veteran','Top speed','The speed limit is a serving suggestion.'],
  ['Granny Gertie','Bingo champion','Gadget efficiency','My other basket is a trophy case.'],
  ['Madge the Menace','Chaos enthusiast','Acceleration','I leave a forwarding address at every corner!'],
  ['Eleanor','Elegant tactician','Precision handling','Do mind the gap. I intend to widen it.'],
  ['Rosie Rocket','Aerospace engineer','Boost duration','Houston, we have a shopping list.'],
  ['Bingo Barbara','Lucky streak specialist','Item recovery','I won this motor in a raffle!'],
  ['Dolores','Unbeaten in her own memoir','Defense','Overtake me? In this economy?'],
  ['Mabel','Knitting club captain','Projectile power','Knit one, purl two, pass you!'],
  ['Agnes','Fearless trail seeker','Off-road grip','Pavement is for pedestrians.'],
  ['Mildred','Retired head mechanic','Impact resistance','That rattle adds horsepower.'],
  ['Pearl','Professional bargain hunter','Shortcut detection','I know a manager. Follow me!'],
  ['Valerie','Former track star','Fast recovery','No time for a cool-down!'],
  ['Shirley','Theatrical showstopper','Launch control','Places, ladies. First is taken.'],
  ['Joan','Unpredictable daredevil','Drift charge','Sideways is still a direction!'],
  ['Edith','Calm under pressure','Stability','The tea has not spilled once.'],
  ['Nana Nitro','Backyard inventor','Experimental boost','I may have voided the warranty.']
].map(([name,style,special,line])=>({name,style,special,line}))

// Top speed, acceleration, handling, brakes, stability, drift, boost, traction, recovery, slots
export const scooters = [
  ['Sunday Special','Classic three-wheel', [6,7,8,7,4,8,6,4,8,2]],
  ['Town & Pantry','Traditional four-wheel',[6,6,7,8,8,6,6,6,7,2]],
  ['Velvet Rope','Luxury tourer',[7,5,6,8,9,4,8,5,5,3]],
  ['Teacup','Compact indoor',[5,9,9,8,5,8,4,3,9,1]],
  ['Mud Pie','Off-road',[6,6,7,6,8,6,5,10,6,2]],
  ['Cherry Soda','Retro cruiser',[7,6,7,7,6,8,7,4,7,2]],
  ['Cast Iron','Heavy duty',[6,4,5,9,10,4,7,8,5,3]],
  ['Slipstream','Aero racer',[9,7,7,5,6,7,7,3,6,1]],
  ['Low Sugar','Low-profile sport',[8,7,8,7,7,9,4,3,5,1]],
  ['Six Pack','Six-wheel expedition',[6,5,5,9,9,5,7,9,4,3]],
  ['Socket Rocket','Electric racer',[7,9,7,6,6,6,9,3,6,1]],
  ['Tea Chopper','Chopper',[8,5,5,5,7,9,8,5,6,2]],
  ['Hot Cross Bun','Mini hot rod',[8,9,7,6,4,8,6,3,7,1]],
  ['Quarter Mile','Drag racer',[10,10,4,4,4,5,9,3,5,1]],
  ['Future Proof','Experimental racer',[8,7,8,6,5,6,10,4,5,2]]
].map(([name,style,ratings])=>({name,style,ratings}))

export function stats(driver=0,scooter=0,parts={}) {
  const [speed,accel,handling,brake,stability,drift,boost,traction,recovery,capacity]=scooters[scooter].ratings
  const r={speed,accel,handling,brake,stability,drift,boost,traction,recovery,capacity}
  function tune(key,a,b){Object.assign(r,Object.fromEntries(Object.entries([{},a,b][parts[key]]||{}).map(([k,v])=>[k,r[k]+v])))}
  tune('motor',{speed:2,brake:-1},{accel:2,stability:-1})
  tune('battery',{boost:2,accel:-1},{recovery:2,boost:-1})
  tune('wheels',{handling:1,accel:1,traction:-1},{stability:2,handling:-1})
  tune('tires',{brake:1,drift:2,traction:-1},{traction:3,speed:-1})
  tune('suspension',{recovery:2,handling:-1},{handling:2,recovery:-1})
  tune('bars',{handling:1,drift:-1},{drift:1,handling:-1})
  tune('bumper',{stability:1,accel:-1},{stability:2,speed:-1})
  tune('basket',{capacity:1,accel:-1},{capacity:1,handling:-1})
  tune('boost',{boost:1,brake:-1},{boost:2,traction:-1})
  tune('spoiler',{stability:1,drift:-1},{brake:1,stability:1,accel:-1})
  const gift=['speed',null,'accel','handling','boost',null,null,null,'traction',null,null,'recovery',null,'drift','stability',null][driver]
  if(gift)r[gift]+=2
  for(const k in r)r[k]=Math.max(1,Math.min(k==='capacity'?3:10,r[k]))
  return r
}

export const gadgets = [
  ['Knitting Ball Launcher','Roll yarn into wheels to tangle a rival.'],
  ['Flying Dentures','Chase the nearest rival ahead until distracted.'],
  ['Banana Bag','Scatter three peels across the road behind you.'],
  ['Pudding Bomb','Lob a sticky puddle onto the racing line.'],
  ['Bingo Blast','Bump rivals away in a ring of confetti.'],
  ['Rolling Pin','Bowl through obstacles and racers.'],
  ['Coupon Tornado','Send swirling vouchers to cloud a rival’s view.'],
  ['Crochet Shield','Absorb the next gadget hit.'],
  ['Turbo Tea','Enjoy a potent burst of speed.'],
  ['Electric Blanket','Protect an area around your scooter from gadgets.'],
  ['Shopping Cart Swarm','Launch three miniature shopping carts.'],
  ['Sticky Jam','Coat a rival’s wheels to reduce grip.'],
  ['False Teeth Decoy','Drop a decoy to catch homing gadgets.'],
  ['Vacuum Vortex','Pull nearby parcels into your basket.'],
  ['Rubber Chicken','Bounce a chicken between lanes and off the barriers.'],
  ['Giant Slipper','Sweep a giant slipper across nearby lanes.'],
  ['Umbrella Glider','Steer in midair and float farther over ramps.'],
  ['Emergency Walker','Leave a fold-out roadblock behind.'],
  ['Mystery Casserole','After a moment, enjoy tea, a shield or a bingo blast.'],
  ['Super Scooter Battery','Supercharge acceleration and boost recovery.'],
  ['Reverse Remote','Send a signal that briefly inverts steering.'],
  ['Bubble Wrap','Ignore bumps from obstacles and scooters.'],
  ['Bingo Jackpot','Win three single-use gadgets.'],
  ['Miniaturizer','Shrink to thread through tight gaps.'],
  ['Giant Grandma','Grow into a heavyweight and shove through traffic.'],
  ['Spring Seat','Hop over trouble, even without a ramp.'],
  ['Feather Duster','Sweep away nearby road hazards.'],
  ['Ice Pack','Leave a slick patch behind.'],
  ['Grocery Grapple','Reel yourself into the next nearby shortcut.'],
  ['Golden Coupon','Cancel the next incoming gadget.']
].map(([name,description])=>({name,description}))

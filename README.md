# LEARN TO FLY

![LEARN TO FLY: a pixelated photo of a pilot with a moustache and a headset, winking in a red-lit cockpit](media/cover.png)

<img src="media/box.png" width="480" alt="LEARN TO FLY as the box of a 16-bit cartridge: a Super Tucano banks over a runway at sunset, a storm behind it, the title in gold on a black grid">

<img src="media/box-3d.gif" width="480" alt="The same box as a plastic cartridge case on a dark table, turning slowly to show its spine">

Working cockpits in pixel art, made for learning: the **Airbus A320**,
the **Boeing 737-800**, the **Embraer E190**, and four military ones: both seats of the
**F-14A Tomcat**, the **A-29 Super Tucano**, the **F-5E Tiger II** and the **Mirage III**. A guide shows you one control at a time and waits
while you use it. In the browser, in English and Portuguese.

**[Open the simulator](https://saulofilho.github.io/learn-to-fly/)** · [Start the course](https://saulofilho.github.io/learn-to-fly/?plane=a29&course=1) · [Fly over the map](https://saulofilho.github.io/learn-to-fly/map.html) · [The flying saucer](https://saulofilho.github.io/learn-to-fly/ufo.html)

All eight cockpits are complete: from a dark, parked aeroplane to a landing and back to dark.
When you only want to look out of the window, there is Rio de Janeiro to fly over, drawn as an old paper map.

The first thing to learn is an Airbus idea, the dark cockpit: when all is normal,
the lights are out. If something is lit, it wants you to look.

![From interception to touchdown on the two main screens, sped up](media/approach.gif)

**In this page:** [the way in](#the-way-in) · [what you can do](#what-you-can-do) · [fly over the map](#fly-over-the-map) ·
[the saucer](#just-for-fun-a-flying-saucer) · [run it](#run-it) · [how true is it?](#how-true-is-it) · [sources](#sources) · [next](#next)

## The way in

![The aircraft door opens onto a warm vestibule, and a dark cockpit behind it](media/door.gif)

The page opens on the door of an aeroplane. Click it: the lever lifts, the door
slides away, and inside you find what this is and the eight cockpits to choose
from. Below them are two pages without a cockpit: the map of Rio and the flying saucer. The name at the top of the simulator takes you back there. An address with
`?plane=a320` (or `b738`, `e190`, `f14`, `rio`, `a29`, `f5`, `m3`) skips the door.

![Nine pixel-art pictures: an A320 mirrored on a wet apron, a 737 at night, an E190 landing, two F-14s, a Super Tucano over the forest, an F-5E by its shelters, a Mirage III above the clouds and a flying saucer with a cow](media/fleet.png)

Every aeroplane on the welcome page is a small solid measured in metres (`src/fleet3d.js`), lit by one sun with real
shadows and painted from short ramps of colour (`src/solid.js`), in its own place and at its own hour (`src/portraits.js`).
Nothing is a photo or a picture file, and the liveries are invented. `node tools/fleet.mjs` makes the sheet above.

Choose an aeroplane there, and the captain says hello before you sit down. A click
or any key skips him, and he stays away if your system asks for less motion.

![Big squares turn into the photo of the pilot, then the name of the aeroplane is written](media/captain.gif)

## What you can do

- **Guide**: thirteen chapters on the A320, the 737 and the E190, fourteen in the front seat of the F-14, seventeen in the back, thirty on the A-29 (seventeen of them the course),
  fifteen on the F-5, sixteen on the Mirage. Each step marks a control in yellow, says what to
  do and why, waits for you, and checks the aeroplane itself. "Do it for me"
  shows the move when you are stuck.
- **Read**: click anything. You get what it is, how to read it, and a sentence
  about what it shows right now. Most entries also name the same thing in the
  other aeroplanes, with a button that takes you there.
- **Fly**: twelve situations on the A320, thirteen on the 737 and on the E190,
  sixteen in each seat of the F-14 and on the A-29, seventeen on the F-5 and on the Mirage,
  with no teacher, from cold and dark to an engine fire. Click any control on the panel to use it.
- **Test**: ten questions a round, on the front panel, the ceiling and the flight computer.
  Find the switch, read the page, spot the one light or knob that is out of place.
- **Without help** (in Test): eight real jobs on each aeroplane, from waking the aeroplane to an
  engine fire. You get a list of what must be true, in any order that works, and
  nothing is marked. Finish with no hints to earn the tick.

### Never flown? The course

The A-29's guide opens with **Learn to fly**: eleven short lessons that expect nothing from you.
What holds an aeroplane up, flying level, turning, climbing and descending, speed, the stall
(on purpose, and out of it), taking off, the road around the runway, coming in, giving up a
landing, and at last the whole circuit alone. You hold the stick; each step waits
until the aeroplane really does what the words ask. The welcome page has a button straight to it.

Part two is six more lessons, each with its own hour and weather: wind from the side, gusts and rain, a storm
and the promise to go around at 500 ft, landing at night, fog on instruments alone, and at last rain, wind and
night together. In the course the aeroplane waits while you read. If a flight ends badly, in this or any other
guide, you can try the same step again.

### The pilot's book

![Drawings from the book: the four forces, a flying and a stalled wing, and the circuit around a runway](media/book.png)

**Book** opens over any cockpit, and the aeroplane waits while you read. Speeds to remember,
why it flies, what to look at, checklists you can tick, the circuit, the
approach, night lamps, weather, rules of the pocket and a small glossary. The speeds and lists are read from
the simulator itself, so the book and the aeroplane cannot disagree. A checklist opens its own
guided chapter or the same job without help, and the pages on night and weather show the
real thing from the cockpit. The last page is a logbook: it writes down the last landings by itself, yours and the automatic ones.

### Your landing, explained

![Two drawings of the same approach: a clean one, and one that sinks below the path and ends in the trees](media/landing.png)

In **Fly**, when the aeroplane has landed and stopped, the panel tells how it went: your path against the ideal one, your
speed against the one to hold, and where the wheels touched, with one piece of advice for the next time. If the flight ended badly it says why.
"Fly it again" puts you back in the situation you started from. It works in all seven front seats, and on the ship it counts the wires.

![An F-14 comes down to the ship at dusk, seen from the side and then from behind, with slow motion at the touch](media/replay.gif)

Above the drawing the landing plays again, seen from outside: from the side to see the nose and the height, from behind to see the wings and
the centre line. It keeps the hour and the weather you flew in, slows down at the touch, and has a bar to stop at any moment (`src/replay.js`).
It repeats what the simulator wrote down ten times a second; flaps, spoilers and reversers do not move in it. `node tools/replay.mjs` makes the picture.

### Your notebook

Every landing you fly by hand in **Fly** or **Without help** goes to the notebook, worth 0 to 100 points: speed, path, touch,
place and centre line, the same five things the explanation above looks at. It draws the last thirty, compares the last
five with the five before, names the fault that repeats most and links to the lesson that treats it. It also keeps the
stars of the missions. Automatic landings and the guide do not count. Open it from the welcome page. It stays in your browser, and you can erase it.

### An engine stops at V1

The last chapter of the A320 and of the 737 is the take-off every airline pilot practises: engine 1 stops as you
pass V1. You keep going, fly it by hand to 400 ft, and only then find out which engine it was, shut it down and clean up the wing.
The two aeroplanes ask for different work: the Airbus writes the list on its screen, and the Boeing pulls at your hand. On the
E190 the engine stops during the climb.

### Hour and weather

![Four windshields: an A320 at dusk under clouds, a 737 on a runway at night, an A-29 in the rain and an F-14 reaching the ship at dawn](media/sky.png)

In **Fly** you choose dawn, day, dusk or night, and fair, cloudy, rain, storm or fog. The
airliners have a windshield now. Outside there are towns that light up, runway
lamps in their real colours, clouds and their shadows, rain on the glass; inside, sun that crosses the panel, dim light at night, and a
seat that moves a little (not if your system asks for less motion). The guide and the test are always on a clear day, except part two of the course.

The weather pushes too. Clouds bring small bumps; rain, gusts from the side and wet brakes; a storm, jumps
of about ten knots that you should not chase. A line under the buttons gives the wind, the gusts, how
much comes from the side and whether the runway is wet. Fair weather is the calm aeroplane it always was.

### The A320 guide

| Chapter | You learn to |
| --- | --- |
| First look | read the flight display, give the autopilot three orders |
| By hand | turn, level and climb with the stick |
| Waking it up | bring in batteries, ground power, APU, inertial units, fuel pumps |
| Telling it where to go | type the route, weights and takeoff speeds into the MCDU |
| Starting the engines | start both and watch the four numbers that matter |
| To the runway | taxi, brake, run the configuration test |
| Takeoff | rotate at 141 kt, raise the gear, hand over to the autopilot |
| Climb, cruise, descent | set the altimeter, watch the systems, start down in time |
| Approach and landing | slow in steps, catch the ILS, land with both autopilots |
| Back to dark | shut everything down in the right order |
| A light comes on / Engine fire | read a warning, follow its lines, confirm |

"Waking it up" to "Back to dark" are one flight. Finish a chapter and the next one goes
on with the same aeroplane; open one directly and the part before it is flown
for you.

![The overhead panel with the engines running](media/overhead.png)

### The Boeing 737-800

![The 737-800 panel on final approach](media/panel-737.png)

The same job, another philosophy. The yoke holds nothing for you, so you trim.
The thrust levers move by themselves. Nothing stops you from stalling: the
column only shakes. A warning tells you where to look, not what to do.

| Chapter | You learn to |
| --- | --- |
| First look | set a number, press a button, read the strip, see the levers move |
| By hand, with trim | pull in a turn, and trim the load away |
| Wake the aeroplane | put each source of electricity on its bus by hand, align the inertial units |
| Program the flight | type position, route, weights and speeds into the CDU, and press EXEC |
| Start the engines | give air, wait for 25% N2, add fuel, then clear the ceiling light by light |
| To the runway | taxi and brake |
| Takeoff | arm, TO/GA, rotate at VR, clean up, hand over |
| Climb, cruise, descent | VNAV up, LVL CHG down, the altimeter both ways |
| Automatic landing | catch both beams and join the second autopilot |
| Back to dark | hand over to the APU, then shut everything down |
| Generator fault / Engine fire | word, place, switch, dark; five actions in order |

![The 737 overhead panel, dark but for the green window heat](media/overhead-737.png)

### The Embraer E190

![The E190 panel on final approach](media/panel-190.png)

Between the other two. The thrust levers move by themselves, as on a Boeing.
Near a stall the column shakes, and then the computer takes strength from your
pull, half way to an Airbus. The guidance panel has no windows: every number you
choose appears on the flight display, and its colour says who chose it. Magenta
is the flight computer, green is the panel or a beam, cyan is you.

| Chapter | You learn to |
| --- | --- |
| First look | tell who is in command by the colour, change level with FLCH |
| By hand | fly the green flight path ring, trim, and meet the stall protection |
| Wake the aeroplane | two batteries, ground power, fire test, APU, and little else |
| Program the flight | type on the MCDU: position, route, weights, thrust, speeds |
| Start the engines | turn one knob to START and watch the computer work |
| To the runway | lights, brake, roll and stop |
| Takeoff | wake the autothrottle with your hand, rotate at 132 kt, clean up |
| Climb, cruise, descent | change the pressure, scan the ceiling, start down in time |
| Automatic landing | one autopilot, flaps 5, and AUTOLAND 1 on the strip |
| Back to dark | APU first, then engines, then everything you moved |
| Generator fault | read the message, look at the drawing, reset one knob |
| Engine fire | silence, cut, pull, turn |
| An engine stops | read the message list, find the cause, shut down the right one |

On the ceiling every knob points up and every button is pressed in, and that means
normal. The computers choose who feeds each bus, close the packs for the engine
start and wake the spare pumps. You look for the one thing that is out of line.

![The E190 overhead panel, every knob at twelve o'clock](media/overhead-190.png)

### The F-14A Tomcat

![The F-14A front seat, a few seconds from the ship](media/panel-f14.png)

No colour screens and no route to follow. You read needles by their angle, two
green tubes and a sheet of glass with light on it. The wings move by themselves
with the Mach number. And you land by the angle of the wing, not by the speed: 15
units, whatever the weight.

| Chapter | You learn to |
| --- | --- |
| First look | read drums and needles, tell the screens where to lead you, find the ship |
| Wings that move | light the afterburner, pass Mach 1, watch the wings fold and come back |
| On speed, by hand | trim for 15 units, use power for height, automatic throttle, direct lift |
| Wake the aeroplane | borrow electricity and air from the ship, test every lamp, close the canopy |
| Start the engines | turn with air, add fuel at 20%, watch the heat, right then left |
| Taxi to the catapult | dampers, displays, follow the yellow shirt, unfold the wings |
| The catapult | flaps, kneel, brake off, MIL, salute |
| Climb, level, turn home | an autopilot that only knows "stay like this", and a needle that knows the way |
| Getting ready to land | hook, gear, flaps, automatic throttle, in order |
| A landing on the ship, by hand | keep the ball in the middle to the deck, then MIL at once |
| The ship lands you | let the computer on the ship fly the approach |
| Park and shut down | fold the wings, roll to the bow, give the silence back |
| A generator drops out | read one word, see that nothing else changed, reset it |
| Engine fire | throttle, handle, button, on the side of the light |

Every lesson that has a cousin in an airliner points to it.

### The back seat of the F-14A

![The back seat of the F-14A, five aeroplanes on the round tube](media/panel-rio.png)

There is no stick, no throttle and almost no view. You are the radar intercept
officer: you work the radar, decide who is out there, and tell the pilot where to
go. One tube shows what the antenna hears, raw. The other is a map drawn by a
computer from 1973. The pilot is simulated, and does what you ask.

| Chapter | You learn to |
| --- | --- |
| First look | tell the two screens apart, and talk to the pilot |
| Read the round tube | read a symbol, change the scale, hook somebody and ask his height |
| Sweep the sky | choose a mode, a width and a height for the beam |
| Take hold of one | lock on by hand, and know what it costs |
| Wake the back seat | coolant before radar, then everything that listens or talks |
| Teach it where it is | align the gyros on a ship that moves |
| "Ready" | send the pilot to the catapult, then let the radar transmit |
| Find him | answer the ship, put the beam at the right height, hook the stranger |
| Go and look | send the pilot behind him, and see his face on the camera |
| Back to the ship | choose home, quiet the radar, read the numbers aloud |
| Good night | radar first, coolant last |
| Friend? | ask everybody who they are, and what silence means |
| A place on an empty sea | type a point with ten keys and have the pilot fly there |
| He turned and vanished | why speed radar loses somebody who flies across, and the way round it |
| Somebody near the water | find a low aeroplane against the whole sea |
| The radar has a fever / Lost | save it from the heat, get home without the gyros |

You look, name and guide. Nothing is ever fired.

### The A-29 Super Tucano

![The A-29 on short final, the runway behind the glass](media/panel-a29.png)

Modern screens, and one of everything else: one propeller, one lever, one pilot.
You read power as torque, because the propeller always turns at the same speed.
The autopilot holds the route and the glide path but never touches the lever, so
the speed is always yours. It wakes up on its own battery, and when the only
engine burns, it becomes a glider.

| Chapter | You learn to |
| --- | --- |
| First look | read the glass, the two screens, torque instead of fan speed |
| By hand | power is climb, trim is speed, and why the nose wants to turn |
| Slow, and slower | hold the approach speed, hear STALL, recover, clean up |
| Wake the aeroplane | battery, screens, lamp and fire tests, canopy, pump |
| Start the engine | 13% for fuel, 55% for idle, and watch the heat |
| Ready to go | avionics, alignment, air, pitot heat, auto rudder |
| Take-off | pull at 90 kt, wheels, then flaps, then 160 kt |
| Out over the forest | the autopilot one button at a time, and three kinds of speed |
| The way home | choose the point, go down by hand, line up |
| Landing | the autopilot holds the line, you hold the speed, then you land it |
| Put it to sleep | screens, engine, battery, in that order |
| Generator fault | read VOLT and AMP, reset once |
| Fire, and no other engine | cut, shut off, glide, land without power |

### The F-5E Tiger II

![The F-5E on short final, farmland around the runway](media/panel-f5.png)

Small, fast and bare. Two engines with afterburners, a wall of round clocks in
pairs, and no autopilot at all: a well-trimmed aeroplane is the only rest you
get. The flaps think for themselves, the nose leg stretches to help the
take-off, and a parachute does most of the stopping.

| Chapter | You learn to |
| --- | --- |
| First look | read the clocks in five glances, compare the twins, look for an autopilot that is not there |
| By hand | roll, pull 3 G, see the flaps come out alone, brake, trim |
| The green ring | land by the angle, go past it until the wing shakes, recover |
| Faster than sound | light the afterburners, check the nozzles, pass Mach 1, read the price in fuel |
| Wake the aeroplane | battery, lamp test, generators, pumps, canopy, a hose from outside |
| Start the engines | air, 10%, fuel, left engine first |
| Ready to go | flaps, dampers, the long nose leg, pitot heat |
| Take-off | MIL, MAX, pull at 135 kt, wheels up before 260 |
| Level, and balanced | level off by hand, trim, even out two unequal tanks |
| The way home | one needle for the field, one line for the runway |
| Landing | three green, green ring, four lamps, parachute |
| Put it to sleep | let the parachute go, then switch off in order |
| Generator fault | lamp, panel, switch: reset, then on |
| An engine goes quiet | hold 240 to 250 kt and let the wind relight it |
| Fire in the right engine | starve it, then land on the other |

### The Mirage III

![The Mirage III on short final, red earth around the runway](media/panel-m3.png)

A triangle with one big engine. It has no tail, no flaps and, in this study, no
autopilot. It turns hard and pays for it in speed, so the engine is never far
from your mind. The throttle also twists, to light the afterburner. And the
panel speaks French: the guide teaches the words as you meet them, and Read
explains every label.

| Chapter | You learn to |
| --- | --- |
| First look | read a grey ball, find the engine inside its yellow line, meet TRAIN, RENTRE and SORTI |
| By hand | pull 4 G and watch the speed drain, buy it back, use the airbrakes |
| Green and amber | land by the angle, and feel a delta sink without dropping |
| Faster than sound | twist, wait for the green lamp, watch the intake cones, never let go of the power |
| Wake the aeroplane | battery, lamp test, generator and alternator, pump, canopy |
| Start the engine | arm, press, 1,000 turns, fuel: nobody needed outside |
| Ready to go | open the wing tanks, dampers, trim, probe heat |
| Take-off | nose to 10° at 120 kt, wait for 190, wheels up before 240 |
| Level, and counting | level off by hand, turn litres into minutes |
| The way home | one triangle for the field, one line for the runway |
| Landing | green and amber at 180 kt, parachute every time |
| Put it to sleep | let the parachute go, then switch off in order |
| Full wings, thirsty engine | read two fuel needles, find the forgotten switch |
| The ball dies | borrow from the converter, bring the alternator back |
| The only engine goes quiet | follow the red card on the wall and relight |
| Fire, and then a glider | stop the engine, shut off, glide, land without power |

### Hands

Buttons and switches act on a click. Knobs and levers open a small menu: turn,
push, pull. Drag to move, wheel or pinch to zoom. Arrow keys are the stick (down
pulls the nose up), B is the brakes, and your keyboard types into the flight computer when
it fills the view. Escape goes back to the whole panel.

A video-game controller works in the cockpits and over the map: the left stick flies (towards you raises the nose), the right
trigger adds power and the left one takes it away, A brakes, Start pauses. In the cockpits the levers stop at each notch until you let the
trigger go. Press any button once so that the browser sees it. The back seat of the F-14 has no stick, so there it does nothing.

![The whole panel](media/panel.png)

### Sound

Two engines that follow their own N1 and N2, wind, gear and brakes, all made in
the browser. Red warnings repeat a chime until you press MASTER WARN (overspeed
stops only when you slow down); amber ones ring once. Switching the autopilot
off has its own call, and so does coming near the chosen altitude by hand. The
heights before landing, V1, ROTATE and RETARD are spoken by an English voice of
your system; if there is none, you hear two short pips and read the caption. The
Sound button turns it all off.

The 737 has its own set: bell for fire, clacker for overspeed, stick shaker, a
horn for gear and configuration, a siren when the autopilot lets go. The E190
mostly talks: HIGH SPEED, LANDING GEAR, AUTOPILOT, THROTTLE, NO TAKEOFF. It
borrows the 737's bell for fire. On the F-14 an officer on the ship talks to you
(CALL THE BALL, POWER, WAVE OFF), the pedals shake above 21 units, and a fire
makes no sound at all. In its back seat the pilot answers you. The A-29 has one engine in front and a voice that names
the trouble: STALL, PULL UP, SPEED, LANDING GEAR, MINIMUM, JOKER, BINGO. The F-5 never speaks: a
horn for forgotten wheels, a thump when the burners light, and the lamps. The Mirage
does the same, with one engine.

The sounds follow the logic of the real ones, but they are not recordings, and
their pitch and rhythm were not checked against an aeroplane. On an A320,
"rotate" is said by the other pilot.

## Fly over the map

![A Super Tucano flies past the Sugarloaf, over Rio de Janeiro drawn as an old paper map in relief](media/chart.gif)

Out of the cockpit: `map.html` is Rio de Janeiro as an old paper map that you can fly over. There is nothing to learn first.

- **Seven aeroplanes**, two airports (Santos Dumont and Galeão), and starts over the sea or about to land.
- **Twelve places to find**, from the Sugarloaf to Paquetá island. The page says how far the next one is and to which side.
- **T** lets the aeroplane do the tour by itself. **M** opens the flat map: click a place to be led to it. **V** looks from inside. **P** pauses.
- **Three papers:** old map, night and rubber stamp.
- **Eleven missions**, below.
- Arrows for the stick, **W** and **S** for power, **B** for the brake; on a phone, the pad and the buttons; or a [controller](#hands).

The coast, the hills and the avenues were put down by hand and simplified, and the small streets are made up, so it is no good for navigation. The flying is simple on purpose: the cockpits have the real thing. The look is a tribute to [CarDOSgraphy](https://lab.mektxt.com/cardosgraphy/) by MEK; the map, the tiles and the code here are our own. `src/chart/land.js` is the land, `craft.js` the flying, `draw.js` the picture, `missions.js` the missions, `page.js` the page. `node tools/chart.mjs` makes the three pictures again.

### Rio from the cockpit

![The A-29's cockpit in a gentle turn, with the hills of Rio and Botafogo bay through the canopy](media/janeiro.png)

The same map is also outside the window of the full A-29. In **Fly**, choose **Rio de Janeiro**: you start on the runway of Santos
Dumont, with every switch, screen and rule of the real cockpit simulation, and land where you like. The points of the route
are 01 Sugarloaf, 02 the Christ, 03 the line into Galeão, 00 Santos Dumont and 04 Galeão. The approach needles look at the
runway in front of you, from either side of both airports. The hills are solid: **PULL UP** sounds when one is ahead. The side
panel says what is near and where. The hour, the wind and the rain work here too, and the landing goes to your notebook.
`src/a29/rio.js` is the airports and the ground, `src/a29/riowin.js` the view, and `node tools/janeiro.mjs` makes the picture.

### Looking to the side

![The view to the left from the A-29: the wing with its roundel, the canopy rail, and the Christ on his hill beyond the wing tip](media/side.png)

In the A-29, hold **Q** or **E** to look over the left or the right wing, or use the two buttons above the panel; on a controller, the shoulder buttons. Let go and the panel comes back. It works in Fly, in the guide and in the flights without help, with every hour and weather, over the forest and over Rio.

When the wing on that side goes down, your head goes up a little, so what you are circling stays in sight. The instruments are behind you then, so speed, height and bank are written under the picture. A real pilot would look back at the panel, or read them in the glass.

The eyes point 80° away from the nose. `src/a29/side.js` turns that into a heading, a pitch and a bank of its own, and the same window code draws the world. `test/side.mjs` checks it.

### Missions from the cockpit

![A red and white ring in the A-29's glass, low over the sea beside the beach, with the next ring behind it](media/cabin.png)

Four missions with the whole A-29, at the top of **Fly**. Each gives up to three stars, and **Show me how** flies it for you with the same stick and lever.

- **Around the Christ:** one turn, less than 2.2 km away, between 2,400 and 3,200 feet.
- **Race along the beaches:** eight rings from Leme to São Conrado. The next one waits behind, drawn thin.
- **From one airport to the other:** off from Santos Dumont, around to the west, and into Galeão with the needles.
- **The engine stops:** 3,400 feet over the bay with the glass dark. Hold 120 kt, pull EMER GEAR, and land.

The line under the panel says where to look and how it is going. Missions are always by day in calm weather. The stars go to the notebook, and a landing is explained as usual; a demonstration gives neither. `src/a29/missions.js` has all four.

### The missions

![A Super Tucano about to fly through a red and white ring in front of Copacabana](media/missions.png)

Each one gives up to three stars: take off, bring it home, fly around the Christ, go from one airport to the other, race
through rings along the beaches, follow the bridge, land in a wind from the side, cross four peaks in an F-14, stop an A320 on the short
runway of Santos Dumont, glide in without an engine, and find Galeão at night in a 737. **Show me first** flies it for you, without stars.

## Just for fun: a flying saucer

![The classic oval saucer lifts a cow in a green beam, over a farm at night](media/ufo.gif)

At the bottom of the welcome page, after the map, there is one craft with no manual: the classic oval one ([`ufo.html`](ufo.html)). It has a lesson of
eleven steps, like the others. Its people have six fingers, so the height is written in sixes, and you learn to read it.
Then you turn 90° without slowing down, borrow a cow, draw in the crops, spoil a photograph and
put the cow back. **Outside** shows the disc from behind. After the lesson, fly freely.

## Install it

LEARN TO FLY is an app: install it from the browser menu ("Install", or "Add to Home Screen" on a phone) and it opens in its own window, also without internet. `sw.js` lists the files it keeps; it is generated, and needs a rebuild when a file is added, renamed or removed.

## Run it

No build, no dependencies. Any static server will do:

```bash
python3 -m http.server 9493
```

`npm test` flies the aeroplane without a browser: known values, the limits the
computers enforce, 48 automatic landings with wind from every side, every
control, the right sound at the right moment, every sentence in both languages, 60
rounds of questions, the whole guide twice through the same controls you click,
and every job without help, which must be possible and must not finish itself.
The 737 gets the same treatment: 24 automatic landings, its electricity, air,
hydraulics and flight computer, controls, words, questions, guide, jobs and sounds.
So does the E190, with 24 landings of its own. The F-14 is launched, flown past
Mach 1 and landed on the ship 27 times by its autopilot, in nine winds and from
three positions; it also has to miss the wires and fly again,
and to refuse to start without the ship's cable and hose. The A-29 is landed 27
times, on the beam and then by hand, in different winds, and six times more with the engine
stopped; then one single aeroplane goes through the eight chapters of the whole flight. The back seat
of the F-14 is checked for who can be seen and who cannot, in each kind of radar mode; its pilot has to
land on the ship from six places and to come up behind five different aeroplanes. The F-5 is
landed by hand 27 times in different winds and three times on one engine; it has to reach its real
top speed, leave the ground later with the short nose leg, and refuse to start without the hose. The Mirage
is landed by hand 27 times and eight times more with the engine stopped; it has to pass Mach 1.95,
lose its engine if you close the throttle up there, and starve with full wings if the transfer is off.

And a simulated person flies every lesson that needs a hand, on all eight cockpits: a third of a
second late, with arrow keys or a thumb on the pad, never exact, eight times each. That is why a
held key starts soft and grows, and why the pad is finer near its middle.

`tools/listen.js` records the engines and warnings without a loudspeaker and checks that each one
stands out from the engine in the situation where it plays (the line to run is at its top; it needs a
browser). The voice belongs to your system and is not measured.

`tools/fits.js` goes through every step of the guide on the screen it is opened on and checks that the
marked control and the words are in view and that a finger fits on the control. On a phone the guide
moves close to the control; what stays small gets a full-size button under the words, and the flight
computers take the phone's own keyboard.

`tools/touch.js` does the same for Fly and Test: it touches every control from the whole panel and opens
120 questions. On a touch screen the first tap on something small comes closer and the second one uses it.

`test/book.mjs` reads every spread of the book in both languages and all eight aeroplanes, and
`test/gusts.mjs` lands every aeroplane in every weather, with its autopilot or the hands of the lessons,
and checks that fair weather changes nothing. The simulated person also flies all the lessons under a
cloudy sky; `WEATHER=rain node test/hand.mjs` or `WEATHER=storm` show how much harder it gets, and there some landings fail, as they should.
`test/debrief.mjs` lands every aeroplane, spoils the landings one fault at a time, and checks that each gets the right advice.
`test/sky.mjs` draws each cockpit at every hour and in every weather, looking for holes in the picture.
`test/replay.mjs` films the landings and checks the picture from both cameras, and `test/ufo.mjs` flies the saucer's lesson.
`test/chart.mjs` checks the map: the hills have about their real height, the runways are dry and flat, all seven aeroplanes take off
from both airports, land at Galeão and fly level hands off, and the tour finds all twelve places. `test/missions.mjs` flies every mission to three stars with a simulated pilot, and
checks that none can be won with hands off. `test/cabin.mjs` does the same with the four missions of the cockpit. `test/janeiro.mjs` takes the A-29 off from Santos Dumont in every
weather and lands it on all four runway ends. `test/progress.mjs` and `test/gamepad.mjs` check the notebook and the controller.

`node tools/media.mjs` redraws most of the pictures above; `tools/fleet.mjs`, `tools/replay.mjs`, `tools/ufo.mjs` and `tools/chart.mjs` make their own, and `node tools/box.mjs` and then `node tools/box3d.mjs` the cartridge box (all need ffmpeg).

## How true is it?

**For study only. It is not flight training, and it is not made by or connected
to Airbus, Boeing, Embraer, Northrop Grumman, Dassault, the US Navy or the Brazilian Air Force. No pilot has reviewed it.**

Layout, colours and limits follow the sources below. The aeroplane is a
simplified model of an A320 with CFM56 engines at about 64 tonnes: speeds, fuel
and thrust are close to real ones, but they are not performance data. The
runway, the ILS and the waypoints are invented.

The book's rules (three miles for each thousand feet, half the speed times ten, and so on) are common
pilots' rules of thumb. Its speeds are this simulator's. The sizes and first-flight years are rounded public figures.
The engine failure is simplified too: the pedals are done for you, the 737's two levers move together, and the steps are a
short version of the real checklists. The saucer is made up from end to end.
Over the map all aeroplanes share one short model with their own speeds: no wind, no flaps, no systems, and wheels that come down by themselves. The wind of one mission is steady, with small gusts.
Seen from the A-29, Rio has the full simulation, but the approach guidance is invented: the real airports do not have it on every runway.
The points of the notebook and the stars are round numbers chosen for learning.
The limits used to judge a landing (how far from the path, how fast, how hard) are round numbers chosen for learning, not an airline's.
Weather is simplified: three waves for the gusts, one wind for each kind of weather, weaker brakes when wet. There is
no ice, no wind shear near the ground and no sliding sideways, and on the runway the aeroplane keeps its line by itself. The ship turns into
its own wind, so there you get only the gusts. In the back seat of the F-14 the weather is only a view.

Shorter than life: the APU starts in about 30 seconds, the inertial units align
in 45 seconds (several minutes in reality), an engine starts in about 30.

Simplified: electricity, hydraulics, air and fuel follow the real logic, with
round numbers. The aeroplane is parked on a taxiway just before the runway and
is shut down where it stops. On the ground it follows the centre line by itself.
The MCDU knows one route, a circuit back to the same runway; INIT, F-PLN, PERF,
PROG and RAD NAV work, and the MCDU can fill in the weights. The first officer's
screens copy the captain's. Both thrust levers move together, except in the
engine fire. The altimeter knob changes the label only. The brake gauge moves in
normal braking so you can see it.

Drawn but not working: cabin pressure, cargo, ventilation, wipers, oxygen masks,
evacuation, flight control computers, radio panels, EXPED, and the ECAM pages
PRES, STS and COND. Not there: ROSE VOR, weather radar, traffic, radio calls.
Anti-ice lights its memo and nothing else.

On the 737: the CDU knows one route, the same circuit, and checks what you type,
but DEP ARR, HOLD and FIX do not work. The generator that drops off always comes
back. Anti-ice, crossfeed, recirculation fan, ignition selector and centre fuel
pumps move and light their lamps, and change nothing else. The lights TAXI to
WHEEL WELL are switches without a beam outside. The panels for doors, wipers,
oxygen, cabin temperature, recorder, circuit breakers and the guarded flight
control switches are only drawn. CWS, the trim cutout, VOR mode and the lights
test too. Minimums are fixed at 200 ft. One extinguisher bottle always puts the
fire out. Both thrust levers move together.

On the E190: only the left MCDU takes typing, it knows the same circuit, and
DLK, RAD and MENU do nothing; the right one shows the radios. Ground power is
always plugged in, and the generator that drops off always comes back. Engine
starts always work, the APU cools for 10 seconds instead of minutes, and the
fire bottle always works. Crossfeed, fuel pumps, ice protection, recirculation
and cabin pressure move and write their message, and change nothing else. The
RAT never comes out: with both generators lost you fly on the batteries. TRUs,
DC bus ties, wipers, recorder, cockpit lights, oxygen, calls, cargo fire, DUMP
and APU EMER STOP are only drawn. Ignition, flight control modes, stall warning
cutout, RAT, roll and yaw trim, CRS, SRC and the buttons beside BARO SET are
only drawn. VNAV climbs and descends at one set speed, and its descent is a
plain 2.8° path. The engine failure always takes engine 1.

On the F-14: the ship stands still on a flat sea, and its landing deck is drawn
straight ahead instead of angled. The ball is drawn much larger than life. There
is one catapult and no wait after the salute. The aeroplane is empty: the weapon
switches move and nothing can fire. No radar in the front seat, no engine stalls, no
manoeuvre flaps, no rudder, and the aeroplane taxis in a straight line. The small
Mach window and the grey HUD glass are helps of this simulator. Both throttles
move together, except for OFF. The autopilot has no VEC/PCD.

The start is shorter than the real one: no circuit breakers, oxygen, seat pins,
emergency hydraulic check or flight control check, and nothing goes wrong if you
hurry, except that the engine does not light. One click turns on the radios and
TACAN, and one the three displays. The wings go straight to 75 degrees. Radar
warning, the rest of the fuel panel, lights, beam receiver, INST and the other
test positions, BOOST and HOLD of the canopy are only drawn.

In the back seat: you talk to the pilot with keys on a panel called INTERCOM, which does
not exist; the real one is a microphone. The pilot, the ship's messages and the
other aircraft are simulated and simple. The radar follows the real logic (what each mode
measures, what it cannot see), with approximate ranges, speeds and timings. The
gyros align in about four minutes and the pilot taxis by himself in a straight line. Turning
the coolant off and on always repairs it. The camera shows simple silhouettes. Weapons,
jamming, the heat sensor, half of the lit buttons around the round tube, gains, filters other than MLC, and most
messages on the drum are only drawn or only light up. Some panels were moved to fit in one view.

On the A-29: this is the first version flown in Brazil, with two screens and a
small third one. The field, the river and the route are invented, and the
aeroplane starts and stops on the runway, so there is no taxi. It is empty: the weapon
switches move and nothing can fire. The autopilot holds the altitude of the
moment you press ALT. The alignment takes 20 seconds instead of minutes, and the
computers wake up in 5. The radios, keypad, GPS, audio panel, oxygen, inside
lights, temperature knobs, spare trim, circuit breakers, SALVO, GAIN, BRT and SYM are
only drawn. Ice protection, inertial separator, under-wing tanks, PMU MAN,
STHD, EXT PWR, BKP BAT, ACFT INTC and SMS move and change nothing, or only write their message. There is no
rudder pedal, no spin and no ejection.

On the F-5: the field, the lagoon and the beacon are invented, the aeroplane
starts and stops on the runway, and the wind is steady. It is empty: the weapon
switches are only drawn, the sight circle and the radar work without anything to
find, and nobody looks at you on the warning receiver. The clocks are drawn in
their places from photographs of one F-5E, but some consoles were rearranged to
fit in one view: the ground crew, the speed brake and flap switches of the
throttles, and the COURSE and HEADING knobs (on the real compass) have panels of
their own. Both throttles move together, except for OFF. The hook is a lamp. The
wheels fall in 18 seconds by the alternate release instead of about 35. A
wrong start only runs hot. Oxygen, canopy jettison, IFF, flares, radio keys,
temperature knobs and external tanks are only drawn; crossfeed, anti-ice and
cabin pressure do little more than move. There is no rudder pedal, no spin and
no ejection.

On the Mirage: it is a IIIE, simplified. The field, the red earth and the beacon
are invented, the aeroplane starts and stops on the runway, and the wind is steady.
It is empty: the weapon switches are only drawn, and the sight and the radar find nothing.
The main clocks are drawn in their places from a photograph of one aeroplane; the switches of the two
side walls and the pedestal were rearranged to fit in one view, and some French labels
are mine. The real one had some automatic help for the height; here there is none. The yellow
marks on the cone clock are a help of this simulator. The compressor only stalls when you close
the throttle above Mach 1.4 or pull too hard above 25,000 ft. Lamps, brake
pressure, oxygen, IFF, air conditioning, seat and the knobs of the scope are only
drawn. No drop tanks, no rocket, no rudder pedal, no spin and no ejection.

The checklists are a teaching version, shorter than an airline's.

## Sources

- [FlyByWire A32NX documentation](https://docs.flybywiresim.com/pilots-corner/a32nx/a32nx-briefing/):
  displays, FCU, ECAM, overhead panel, system pages, MCDU, gear, autobrake and
  flaps. It describes a simulator of the A320neo.
- [FlyByWire beginner guide](https://docs.flybywiresim.com/pilots-corner/a32nx/a32nx-beginner-guide/overview/):
  the order of the steps, from cold and dark to shutdown.
- [How to read the A320 PFD](https://flyawaysimulation.com/ask/answers/airbus-a320-pfd-how-to-read/),
  Fly Away Simulation: mode names.
- Photographs from Wikimedia Commons, used to place the instruments and not
  included here:
  [EC-HHA](https://commons.wikimedia.org/wiki/File:Airbus_A320-214_Vueling_EC-HHA_cockpit_(5508849819).jpg),
  [EC-HQJ](https://commons.wikimedia.org/wiki/File:Airbus_A320-214_Vueling_EC-HQJ_cockpit_detail_(6500487277).jpg),
  [F-GFKH](https://commons.wikimedia.org/wiki/File:Cockpit_of_Airbus_A320-211_Air_France_(F-GFKH).jpg).

- [The Boeing 737 Technical Site](http://www.b737.org.uk/): limits, displays,
  engines, landing gear, flight controls, warnings, stall warning, and the
  overhead panel: electrics, hydraulics, fuel, air, pressurisation, APU, fire.
  Its photograph of a 737-700 ceiling placed the panels; it is not included here.
- Photographs of the 737-800 from Wikimedia Commons, also not included here:
  Cockpit of SP-RSX Boeing 737-8AS Buzz (CC BY-SA 4.0), Boeing 737-800
  Flugsimulator CeBIT 2016 01 (CC BY 4.0), S7 Airlines Boeing 737-800 flight
  deck, Beltyukov (CC BY-SA 3.0), Primary Flight Display of Boeing 737-800
  aircraft (public domain).

- [Embraer 190 summary](https://www.flite.ch/emb/Summary_E190.pdf), Christoph
  Regli: speeds, flap positions, engine limits, autoflight modes and colours,
  automatic landing, messages, and how each system on the ceiling behaves. The
  main source for the E190. It has no picture of the ceiling.
- [EASA type certificate data sheet](https://www.easa.europa.eu/en/downloads/7382/en)
  for the ERJ 170/190 family.
- Photographs of the same family from Wikimedia Commons, not included here:
  [ERJ-170 flight deck](https://commons.wikimedia.org/wiki/File:ERJ-170_flight_deck.jpg)
  (GFDL 1.2), Cockpits of Embraer 175 (CC BY-SA 2.0), Cockpit of LOT Embraer
  ERJ-175LR SP-LIN (CC BY-SA 3.0).

- [Heatblur F-14 manual](https://f14.manuals.heatblur.se/): where each instrument
  and control of the front seat is and what it does, the angle of attack marks,
  the wing sweep program, the display modes, the autopilot, the automatic
  throttle and the landing on the ship. It describes a simulator. The main source
  for the F-14; none of its pictures are included here.

- For the back seat, the same [Heatblur F-14 manual](https://f14.manuals.heatblur.se/): radar
  modes, symbols, keyboard, hand control, camera, alignment, warning lamps. Photographs used to place
  things, public domain and not included here: [F-14 Radar TID](https://commons.wikimedia.org/wiki/File:F-14_Radar_TID.jpg) and
  [AWG-9 rear cockpit TID](https://commons.wikimedia.org/wiki/File:F-14_AWG-9_Rear_Cockpit_Tactical_Information_Display-TID.jpg).
  [AN/AWG-9](https://en.wikipedia.org/wiki/AN/AWG-9), Wikipedia: history and ranges.

- For the A-29, two community projects that build it for a simulator:
  [a-29b-community](https://github.com/luizrenault/a-29b-community) and
  [a-29b-BR](https://github.com/peniku/a-29b-BR): where each control is, the
  pages of the screens, the messages, the engine limits, the order of the start and
  the shutdown. Only facts were used; none of their code, drawings or
  pictures are included here.
- [Embraer EMB 314 Super Tucano](https://en.wikipedia.org/wiki/Embraer_EMB_314_Super_Tucano),
  Wikipedia: engine, weights, top speed, climb.

- [DCS F-5E-3 flight manual](https://digitalcombatsimulator.com/upload/iblock/528/DCS%20F-5%D0%95-3%20Flight%20Manual_ENG.pdf),
  Eagle Dynamics: every control and lamp of the F-5E, the start and shutdown, the
  automatic flaps, speeds, limits, fuel balancing, the airstart and landing on one
  engine. It describes a simulator. The main source for the F-5; none of its
  pictures are included here.
- Photographs from Wikimedia Commons, used to place the instruments and not
  included here: [F-5E cockpit lamp check](https://commons.wikimedia.org/wiki/File:F-5E_Cockpit_Lampcheck.jpg)
  and others of the same type.

- For the Mirage III, people who flew it. Pierre Grange,
  [Mirage III vs Concorde](https://www.concordereference.fr/wp-content/uploads/2021/02/Mirage-III-vs-Concorde-par-Pierre-Grange-Revue-Mach-2.02-N%C2%B053.pdf)
  (in French): the start, take-off and landing speeds, the incidence lamps, the cones,
  the overspeed at Mach 1.4, the practice approach without power. Also
  [The RAAF Mirage Story](https://www.fsb.raafansw.org.au/docPDF/the_raaf_mirage_story_opt_1.pdf),
  [Hush-Kit](https://hushkit.substack.com/p/everything-you-need-to-know-about), and
  [Mirage III in SAAF Service](https://www.saairforce.co.za/pdf/Mirage%20III%20in%20SAAF%20Service%20-%20Part%206.pdf).
- [Dassault Mirage III](https://en.wikipedia.org/wiki/Dassault_Mirage_III), Wikipedia: weights, wing, engine, top speed.
- [Cockpit Mirage IIIE (MAA)](https://commons.wikimedia.org/wiki/File:Cockpit_Mirage_IIIE_(MAA).JPG),
  Wikimedia Commons (CC BY-SA 3.0): the place of the clocks and the words on the red relight card. Not included here.

On the A320, engine limits, the 1+F and 2 flap speeds, the size of the map sector in ARC and
the speed formulas come from general knowledge of the type, not from the pages
above. On the 737, the same is true of the flap speeds on the plate, the reference
and flap manoeuvring speeds, the 84-knot throttle hold, the 104% N1 limit, and
much of the mode logic and callouts, as are the pages of the CDU, its takeoff
numbers, and the duct pressures and start timings. On the E190 it is true of the
stall, reference and takeoff speeds, the thrust limits below 100% N1, the autobrake
settings, the spoken warnings, most message texts, the fire bell, the pages of the
MCDU, the layout of the STATUS, FLT CTL, ELEC and HYD pages, and **the place of
each panel and control on the ceiling**: what they do has a source, where they
sit does not. On the F-14 it is true of the shutdown order (the manual has none),
the times of the start, the thrust, drag and lift numbers, the
weights, the formula from units to degrees, the start of the red marks, the words
of the officer on the ship and when they come, and the limits for coupling to the
ship. In the back seat it is true of the exact ranges, the times to warm up, align and overheat, how long a lost
track lives, and how the pilot flies. On the A-29 it is true of the drag, lift and thrust numbers, the glide
rules (550 ft a mile), the times of the start, the approach speed formula, the BINGO of 180 kg,
and how each autopilot button behaves in detail. On the F-5 it is true of the drag,
lift and thrust numbers, the fuel flow, the times of the start, how far each lamp
lags behind the engine, and how strongly the parachute pulls. No flight
manual of the Mirage was found free to read, so more of it rests on general knowledge: the drag, lift and
thrust numbers, how the generator, alternator and converter share the work, the names and logic of the twelve lamps,
the transfer from the wings, the order of the switches, and how the engine behaves at each step. Check them against a manual before relying
on them.

## Next

- Flying all of them by hand, and correcting what feels wrong.
- Trying everything on real phones: so far they were only simulated.
- Trying the controller with real ones: so far it was only simulated.
- Pedals on the ground, a Cessna 172, and Rio and the side view in the other cockpits.
- The cockpit missions flown by people: their times and limits were set with a simulated pilot.
- A pilot to read the words and the limits.

Pixel fonts: Precinct and Marquee, SIL Open Font License (`fonts/OFL.txt`).

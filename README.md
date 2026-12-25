# DARK COCKPIT

![The A320 panel in pixel art, on final approach](media/card.png)

Working airliner cockpits in pixel art, made for learning: the **Airbus A320**
and the **Boeing 737-800**. A guide shows you one control at a time and waits
while you use it. In the browser, in English and Portuguese.

The A320 is complete, from a dark, parked aeroplane to a landing and back to
dark. The 737 has the front panel and the pedestal, with five chapters; its
overhead panel is still to come.

The name is an Airbus idea: when all is normal, the lights are out. If something
is lit, it wants you to look. That is the first thing to learn here.

![From interception to touchdown on the two main screens, sped up](media/approach.gif)

## What you can do

- **Guide**: twelve chapters on the A320, five on the 737. Each step marks a control in yellow, says what to
  do and why, waits for you, and checks the aeroplane itself. "Do it for me"
  shows the move when you are stuck.
- **Read**: click anything. You get what it is, how to read it, and a sentence
  about what it shows right now. Most entries also name the same thing in the
  other aeroplane, with a button that takes you there.
- **Fly**: twelve situations on the A320, eleven on the 737,
  with no teacher, from cold and dark to an engine fire. Click any control on the panel to use it.
- **Test**: ten questions a round, on the front panel, the ceiling and the MCDU.
  Find the switch, read the page, spot the one light that should not be on.
- **Without help** (in Test, A320 only): eight real jobs, from waking the aeroplane to an
  engine fire. You get a list of what must be true, in any order that works, and
  nothing is marked. Finish with no hints to earn the tick.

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
| Takeoff | arm, TO/GA, rotate at VR, clean up, hand over |
| Automatic landing | catch both beams and join the second autopilot |
| Engine fire | five actions in order, on the right engine |

### Hands

Buttons and switches act on a click. Knobs and levers open a small menu: turn,
push, pull. Drag to move, wheel or pinch to zoom. Arrow keys are the stick (down
pulls the nose up), B is the brakes, and your keyboard types into the MCDU when
it fills the view. Escape goes back to the whole panel.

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
horn for gear and configuration, a siren when the autopilot lets go.

The sounds follow the logic of the real ones, but they are not recordings, and
their pitch and rhythm were not checked against an aeroplane. On an A320,
"rotate" is said by the other pilot.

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
The 737 gets the same treatment: 24 automatic landings, its controls, words,
questions, guide and sounds.

`node tools/media.mjs` redraws the pictures above (needs ffmpeg).

## How true is it?

**For study only. It is not flight training, and it is not made by or connected
to Airbus or Boeing. No pilot has reviewed it.**

Layout, colours and limits follow the sources below. The aeroplane is a
simplified model of an A320 with CFM56 engines at about 64 tonnes: speeds, fuel
and thrust are close to real ones, but they are not performance data. The
runway, the ILS and the waypoints are invented.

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
PRES, STS and COND. Not there: ROSE VOR, weather, traffic, radio calls.
Anti-ice lights its memo and nothing else.

On the 737: the CDU shows one page for the moment and cannot be typed on. There
is no overhead panel, so electricity, hydraulics and air have no switches. CWS,
the trim cutout, VOR mode and the lights test are only drawn. Minimums are fixed
at 200 ft. One extinguisher bottle always puts the fire out. Both thrust levers
move together.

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
  engines, landing gear, flight controls, warnings and stall warning.
- Photographs of the 737-800 from Wikimedia Commons, also not included here:
  Cockpit of SP-RSX Boeing 737-8AS Buzz (CC BY-SA 4.0), Boeing 737-800
  Flugsimulator CeBIT 2016 01 (CC BY 4.0), S7 Airlines Boeing 737-800 flight
  deck, Beltyukov (CC BY-SA 3.0), Primary Flight Display of Boeing 737-800
  aircraft (public domain).

On the A320, engine limits, the 1+F and 2 flap speeds, the size of the map sector in ARC and
the speed formulas come from general knowledge of the type, not from the pages
above. On the 737, the same is true of the flap speeds on the plate, the reference
and flap manoeuvring speeds, the 84-knot throttle hold, the 104% N1 limit, and
much of the mode logic and callouts. Check them against a manual before relying
on them.

## Next

The 737 overhead and its flight from dark to dark, then the Embraer E190, then
military aircraft.

Pixel fonts: Precinct and Marquee, SIL Open Font License (`fonts/OFL.txt`).

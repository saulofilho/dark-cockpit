# DARK COCKPIT

![The A320 panel in pixel art, on final approach](media/card.png)

Learn to read an airliner cockpit. A pixel-art panel of the Airbus A320 where
every needle is alive: click it, fly it, then test yourself. In the browser, in
English and Portuguese.

The name is an Airbus idea: when all is normal, the lights are out. If something
is lit, it wants you to look. That is the first thing to learn here.

![From interception to touchdown on the two main screens, sped up](media/approach.gif)

## What you can do

- **Read**: click anything on the panel. You get what it is, how to read it,
  and a sentence about what it shows right now.
- **Fly**: nine situations, from takeoff to an engine failure. Use the stick,
  the levers and the autopilot, and watch the instruments answer.
- **Test**: ten questions a round. Find the instrument, read the value, or say
  what a colour means. A wrong answer takes you to the instrument.

Drag to move, wheel or pinch to zoom. Arrow keys are the stick (down pulls the
nose up). Escape goes back to the whole panel.

![The whole panel](media/panel.png)

## Run it

No build, no dependencies. Any static server will do:

```bash
python3 -m http.server 9493
```

`npm test` flies the aeroplane without a browser: known values, the limits the
computers enforce, 48 automatic landings with wind from every side, every
sentence in both languages, and 60 rounds of questions.

`node tools/media.mjs` redraws the pictures above (needs ffmpeg).

## How true is it?

**For study only. It is not flight training, and it is not made by or connected
to Airbus.**

Layout, colours and limits follow the sources below. The aeroplane is a
simplified model of an A320 with CFM56 engines at about 64 tonnes: speeds, fuel
and thrust are close to real ones, but they are not performance data. The
runway, the ILS and the waypoints are invented.

Simplified or left out: no overhead panel, no typing on the MCDU, no ROSE VOR,
no weather or traffic on the map, no EXPED. The altimeter knob changes the
label only. The brake gauge moves in normal braking so you can see it. The
system display has six of its pages. The first officer's screens copy the
captain's. Both thrust levers move together.

## Sources

- [FlyByWire A32NX documentation](https://docs.flybywiresim.com/pilots-corner/a32nx/a32nx-briefing/):
  displays, FCU, ECAM, gear, autobrake and flaps. It describes a simulator of
  the A320neo.
- [How to read the A320 PFD](https://flyawaysimulation.com/ask/answers/airbus-a320-pfd-how-to-read/),
  Fly Away Simulation: mode names.
- Photographs from Wikimedia Commons, used to place the instruments and not
  included here:
  [EC-HHA](https://commons.wikimedia.org/wiki/File:Airbus_A320-214_Vueling_EC-HHA_cockpit_(5508849819).jpg),
  [EC-HQJ](https://commons.wikimedia.org/wiki/File:Airbus_A320-214_Vueling_EC-HQJ_cockpit_detail_(6500487277).jpg),
  [F-GFKH](https://commons.wikimedia.org/wiki/File:Cockpit_of_Airbus_A320-211_Air_France_(F-GFKH).jpg).

Engine limits, the 1+F and 2 flap speeds, the size of the map sector in ARC and
the speed formulas come from general knowledge of the type, not from the pages
above. Check them against a manual before relying on them.

## Next

Boeing 737-800, Embraer E190, then military aircraft.

Pixel fonts: Precinct and Marquee, SIL Open Font License (`fonts/OFL.txt`).

// src/braindance/roam/story-script.js: the story, to be played as David: ten
// chapters, one for each episode of the first season and called what it is
// called. Data only; story.js plays it, hud/Story.jsx says it.
//
// A chapter is a list of steps, one after another:
//
//   say    lines over the drive, nobody stops (`call`: over the holo)
//   talk   lines with the picture cut to whoever says them, at a stop
//   go     to a stop (people.js) or a place `at`, however the player likes;
//          `over`: what is said on the way (`call`: over the holo); `beside`:
//          who rides along
//   gig    one of the gigs (jobs.js), won
//   fight  on foot, `count` of `who`, at a stop, near `at` or in a `room`
//          (brawl.js)
//   use    E, at a place: `what` it does
//   enter  in at a room's door (`auto`: it is where one wakes up); `touch`
//          something in it (`over`: what is said meanwhile, `past`: how far in,
//          for each of it); `leave` it
//   lift   `count` chips, off whoever sleeps in a `room`; it `pays`
//   crush  the Cyberskeleton, worn, in a `room`: `count` of them, all down
//          (heavy.js); `over`, and after how many of them each is said (`past`)
//   boost  the Sandevistan, on for so many seconds
//   shop   the workshop's counter, opened
//   light  night, day or dusk
//   black  a black picture and what is said over it; `to`: where one is after,
//          `sound`: what is heard as it goes black (chimes.js); `seen`: what is
//          to be seen of it, if anything: a `room` or a `stop`, as it is when
//          the story `wants` that of it, by whoever speaks or by its own `shots`
//   pay    the ticket, bought
//
// What they say is ours, in their voices, and never a line of the show's.
import { AFTER_C, BEFORE_C, TOWER_C } from "../../world/inside/court-places.js";
import { place } from "../../world/inside/doc-places.js";
import { MANY } from "../../world/inside/skeleton-places.js";
import { MANY_T } from "../../world/inside/tower-places.js";

const say = (...lines) => ({ do: "say", lines });
const call = (...lines) => ({ do: "say", call: true, lines });
const talk = (stop, ...lines) => ({ do: "talk", stop, lines });
const go = (to, goal, more = {}) => ({ do: "go", to, goal, ...more });
const gig = (id, goal) => ({ do: "gig", id, goal });
const press = (stop, goal, what, more = {}) => ({ do: "use", stop, goal, what, ...more });
const enter = (room, goal) => ({ do: "enter", room, goal });
const leave = (room, goal) => ({ do: "leave", room, goal });
const touch = (room, use, goal) => ({ do: "touch", room, use, goal });
/** The same as talk, in a room of its own (world/inside/plans.js). */
const within = (room, ...lines) => ({ do: "talk", room, lines });
const light = (to) => ({ do: "light", to });
const black = (...lines) => ({ do: "black", lines });
/** What is said on the way somewhere. */
const over = (...lines) => ({ over: lines });
const holo = (...lines) => ({ over: lines, call: true });

/** Who is not in the street any more: after which chapter's step that says so
 *  (the first black one of it), or from its beginning. */
export const GONE = [["pilar", 3], ["maine", 5], ["dorio", 5], ["kiwi", 8, true], ["rebecca", 9, true]];

/** Which writing of it this is. One more whenever steps move: whoever was in
 *  the middle of a chapter then begins that chapter again (story.js). */
export const SCRIPT = 10;

export const CHAPTERS = [
  {
    id: "down", title: "Let You Down", line: "Home, and late for school",
    steps: [
      light("night"),
      call(["gloria", "David. It's two in the morning. Are you coming home or not?"], ["david", "On my way, Mom."]),
      go("h4", "Go home to Megabuilding H4"),
      enter("flat", "Go up. Gloria is awake"),
      within("flat",
        ["gloria", "There's food. Your jacket is dry. Don't lose this one."],
        ["gloria", "One day you will look down on all of it from the top of that tower. Promise me."],
        ["david", "I promise. Go to sleep, Mom."]),
      touch("flat", "jacket", "Take your jacket"),
      light("day"),
      leave("flat", "Go to school"),
      go("academy", "Get to Arasaka Academy", holo(
        ["gloria", "You have your badge? Your lunch? Your brain?"],
        ["david", "Two out of three."],
        ["gloria", "I work double shifts for the third one, David."])),
      enter("class", "Go in. You are late"),
      within("class",
        ["teacher", "Mister Martinez. That is a jacket. It is not a uniform."],
        ["katsuo", "Did your mother wash it, or find it?"],
        ["david", "Morning, Katsuo."],
        ["katsuo", "You people run stolen updates and wonder why things break."]),
      touch("class", "seat", "Sit down and log in"),
      { ...within("class",
        ["teacher", "Close your eyes. Breathe in. And out. And out. And out. And out."],
        ["katsuo", "What is that? Get it off me. Get it OFF!"],
        ["teacher", "And out. And out. And out."]), use: "crash" },
      { ...black(["academy", "Unlicensed software. A class is down. The damage is on his account, Mrs. Martinez."], ["gloria", "I will find the money. My son stays in this school."]), to: "academy", seen: { room: "flat" } },
      say(["david", "Mom, I can quit. It's fine."], ["gloria", "Get in the car, David."]),
      light("dusk"),
      go({ at: [1.85, -250], high: 3, near: 16 }, "Ride home with Gloria", { beside: "gloria", ...over(
        ["gloria", "I can take more nights on the ambulance."],
        ["david", "You already work nights."],
        ["gloria", "Then I will work them faster."],
        ["gloria", "David. What is that behind us?"]) }),
      { ...black(["gloria", "David!"]), sound: "crash" },
      { ...enter("wreck", "Get up"), auto: true },
      touch("wreck", "gloria", "Get to her"),
      { ...within("wreck",
        ["trauma", "Trauma Team. Two on the ground. Reading them now."],
        ["david", "She's hurt. Please. She's right here."],
        ["trauma", "No policy. And no policy. Neither of these is a client."],
        ["david", "She drives an ambulance! She's one of you!"],
        ["trauma", "Leave them for the city. We are done here."]), use: "trauma" },
      { ...black(["david", "Mom?"], ["david", "The clinic called at four in the morning. It was a recording."]), to: "h4", seen: { room: "flat" } },
      light("night"),
      enter("flat", "Go home"),
      touch("flat", "sofa", "Sit down"),
      say(["david", "It's so quiet in here."]),
      touch("flat", "bag", "Go through Gloria's things"),
      say(["david", "A spine. Military. Where did you get this, Mom?"]),
      { ...black(["david", "The rent. The school. The hospital that did not save her."], ["david", "Everybody sent a bill. Nobody came."]), to: "academy", seen: { room: "flat", shots: [
        { at: [2.0, 1.45, 1.1], to: [2.0, 1.4, 3.15], fov: 40 },
        { at: [1.9, 1.65, 1.9], to: [-2.2, 0.95, -0.7], fov: 46 }] } },
      light("day"),
      say(["katsuo", "I heard about your mother. Arasaka sends its regrets."]),
      { do: "fight", who: "katsuo", count: 1, stop: "academy", goal: "Shut Katsuo up", lose: true },
      light("night"),
      go("doc", "Take what Gloria hid to Doc", over(
        ["david", "He hit me and I never even saw it."],
        ["david", "With that thing I would have seen it."])),
      talk("doc",
        ["doc", "Well, look at that. A Sandevistan. Kids don't own these. Dead soldiers do."],
        ["doc", "I'll give you the rent for it. One month. Because I like you."],
        ["david", "I'm not selling. Put it in me."],
        ["doc", "It eats people. When it's done with you, I take it back out. Deal?"],
        ["david", "Deal."]),
      press("doc", "Lie down in the chair", "Lie down"),
      { ...black(["doc", "Bite on this. It is going to hurt one of us."]), seen: { stop: "doc", shots: [{ at: place([-0.98, 1.2, -3.42]), to: place([0.12, 1.62, -2.84]), fov: 44 }] } },
    ],
  },
  {
    id: "boy", title: "Like a Boy", line: "The girl on the train",
    steps: [
      say(["doc", "Look at you. Still breathing. Go on. Try it."]),
      { do: "boost", for: 3, goal: "Hold Shift at the wheel" },
      say(["david", "Everything stopped. Everything but me."]),
      { ...black(["david", "School starts at eight. I have not slept. I have never been so awake."]), to: "academy", seen: { room: "flat" } },
      light("day"),
      enter("class", "Katsuo is in class. Go in"),
      within("class",
        ["teacher", "Mister Martinez. You are late, and you are not enrolled."],
        ["katsuo", "Look who walked here. How is your mother? Oh."]),
      { do: "fight", who: "katsuo", count: 1, room: "class", use: "fight", goal: "Katsuo again. Shift this time" },
      say(["katsuo", "What... what did you do to yourself?"], ["david", "Nothing you could afford."], ["teacher", "Mister Martinez. You are expelled. Please breathe."]),
      leave("class", "Walk out"),
      light("night"),
      say(["david", "I can't go up there tonight. Trains run till morning."]),
      enter("ncart", "Get on the NCART by Megabuilding H4"),
      say(["david", "That girl at the end. She took his chip and he never felt it."]),
      touch("ncart", "lucy", "Go up to the girl at the end of the carriage"),
      within("ncart",
        ["lucy", "You saw that. Nobody sees that."],
        ["david", "You were slow. To me."],
        ["lucy", "So that is what you have in your back. How long does it last?"],
        ["david", "Long enough."],
        ["lucy", "Five suits, five chips. Only while they sleep. Thirty for you, seventy for me."]),
      { do: "lift", room: "ncart", count: 5, pays: 2500, goal: "Lift five chips while they sleep" },
      within("ncart",
        ["lucy", "Five. Not bad for a schoolboy."],
        ["david", "They never even looked at us."],
        ["lucy", "Your nose is bleeding. Hey. Look at me. Hey!"]),
      { ...black(["lucy", "Do not die on my train."], ["doc", "Too long and too fast. One of these when it hums. Two when it screams."], ["lucy", "Can you walk? Good. I know somewhere with a view."]), to: "roof", seen: { room: "ncart", shots: [
        { at: [0.2, 0.4, -5.75], to: [0.42, 1.5, -6.72], fov: 46 },
        { at: [0.0, 0.5, -4.6], to: [0.05, 2.6, -2.2], fov: 62 },
        { at: [0.3, 0.75, -6.0], to: [0.42, 1.5, -6.72], fov: 34 }] } },
      enter("lucy", "Go up to Lucy's"),
      within("lucy",
        ["lucy", "This is me. Nobody comes here."],
        ["david", "You really like the Moon."],
        ["lucy", "I am going to live on it. Do you want to see?"]),
      enter("moon", "Put on the wreath on the table"),
      within("moon",
        ["lucy", "Well? You can breathe. You do not have to, but people like to."],
        ["david", "This is a braindance? I can feel the dust."],
        ["lucy", "Jump. Go on. Everybody wants to jump."]),
      touch("moon", "buggy", "Jump about. Then get in the buggy"),
      { ...within("moon",
        ["lucy", "Hold on to something!"],
        ["david", "Do you even know how to drive this?"],
        ["lucy", "I have crashed it four hundred times!"]), use: "ride" },
      touch("moon", "him", "Sit down by her at the edge"),
      { ...within("moon",
        ["lucy", "That is everybody there is. All of them. And not one can reach us."],
        ["david", "Then go. For real."],
        ["lucy", "One way is fifty thousand. I count it every night."],
        ["david", "I could help you count."]), use: "sit" },
      { ...black(["maine", "Wake up, kid."], ["maine", "You have something of mine in your back."]), to: "crew", seen: { room: "lucy", wants: "maine" } },
    ],
  },
  {
    id: "smooth", title: "Smooth Criminal", line: "Maine wants his spine back",
    steps: [
      talk("crew",
        ["maine", "That Sandevistan was mine. Bought and paid for. Your mother was bringing it."],
        ["david", "Lucy? You knew?"],
        ["dorio", "He's standing up, Maine. The last one couldn't do that."],
        ["rebecca", "He's so small! Can we keep him?"],
        ["maine", "You owe me a spine, kid. So you work. Can you drive?"]),
      call(["kiwi", "Tanaka, of Arasaka, never drives himself. Five taps on our street will tell us when he is driven."], ["kiwi", "Tanaka. Like your friend at school. Yes."]),
      gig("kiwi", "Pull the taps for Kiwi"),
      call(["maine", "Now get it to Afterlife before the Tyger Claws work out who has it."]),
      gig("maine", "Get what Kiwi heard to Afterlife"),
      enter("afterlife", "Go down into Afterlife"),
      within("afterlife",
        ["emmerick", "Stop. How old is the small one?"],
        ["rebecca", "Old enough to shoot you in the knee! Pick a knee!"],
        ["rogue", "Let them in, Emmerick. The loud ones tip."]),
      touch("afterlife", "claire", "Order something from Claire"),
      within("afterlife",
        ["maine", "You were fast. Faster than the last one. Here is your cut."],
        ["dorio", "Drink that slowly. What are you, seventeen?"],
        ["david", "Is that a problem?"],
        ["maine", "Not down here. You run with us now, kid. Do not make me regret it."]),
      leave("afterlife", "Go back up to the street"),
      say(["lucy", "I would have told you. After."], ["david", "Was the Moon a trick too?"], ["lucy", "Drive, David."]),
    ],
  },
  {
    id: "lucky", title: "Lucky You", line: "One of the crew",
    steps: [
      say(["lucy", "Maine is the loud one. Dorio is the one who decides."], ["lucy", "If Rebecca shoots near you, she likes you."], ["david", "Near me?"]),
      go("crew", "See what the crew needs"),
      talk("crew",
        ["maine", "Everybody gets an hour with the kid. Nobody breaks him."],
        ["pilar", "Me first! You have never had that car on two wheels, have you?"]),
      gig("pilar", "Put the S4 on two wheels for Pilar"),
      call(["rebecca", "Last one to KNJ's pays!"], ["david", "I have a Sandevistan, Rebecca."], ["rebecca", "Then you can carry the bowls!"]),
      go("kabuki", "Eat at KNJ's with everybody"),
      say(["rebecca", "Pilar ate four. Four! He said the sauce was talking to him."], ["pilar", "It has a lot to say."]),
      go("turf", "Maelstrom took something of Maine's. The Totentanz", holo(
        ["kiwi", "Maelstrom. Touch nothing. Let nothing touch you."],
        ["kiwi", "And do not let Pilar talk to them."])),
      enter("totentanz", "Go in after it"),
      { do: "fight", who: "maelstrom", count: 4, room: "totentanz", goal: "Get it back from Maelstrom" },
      leave("totentanz", "Get out of there"),
      { ...black(["pilar", "Drinks! All night! On Maine!"], ["maine", "They are not on Maine."]), seen: { room: "afterlife" } },
      { ...enter("yard", "Walk with them"), auto: true },
      { ...within("yard",
        ["rebecca", "And then he fell over his own arm! His own ARM!"],
        ["kiwi", "You are all very loud."],
        ["pilar", "Hey! You, up there! Kabuki has toilets! They have doors and everything!"],
        ["maine", "Leave him, Pilar. That one's not well."],
        ["pilar", "Look at that thing! Who built your arm, friend? Your mother?"],
        ["psycho", "Say. That. Again."]), use: "taunt" },
      { ...within("yard",
        ["rebecca", "Pilar?"],
        ["rebecca", "Get up. It isn't funny. Pilar. Get UP!"]), use: "shot", sound: "shot" },
      { do: "fight", who: "psycho", count: 1, room: "yard", use: "fight", goal: "He is going for Lucy. Stop him" },
      { ...within("yard",
        ["maine", "Kid. It's done. He's done. Let go of him."],
        ["rebecca", "He was only talking to him. He's always only talking."],
        ["maine", "We bury him, and we work. That's all there is."]), use: "after" },
      { ...black(["kiwi", "I'll tell the police something. Go home. All of you."]), to: "roof", seen: { room: "yard", wants: "after" } },
      go("roof", "Lucy went up on her roof", { up: true }),
      talk("roof",
        ["lucy", "It was not a trick. The Moon. Everything else was."],
        ["david", "Then I'm taking you there."],
        ["lucy", "People die of promises like that. I watched one today."],
        ["david", "Fifty thousand. One way. I can count too."]),
    ],
  },
  {
    id: "eyez", title: "All Eyez on Me", line: "Somebody is filming",
    steps: [
      go("crew", "Kiwi has found something"),
      talk("crew",
        ["kiwi", "Tanaka buys braindances he should not. Whoever makes them signs JK."],
        ["david", "Jimmy Kurosaki. I know that cut. I have seen every one of them."],
        ["maine", "A fan. Good. You're the bait."]),
      gig("chips", "Lift five of JK's chips at Kabuki with Lucy"),
      go({ at: [120, -262], high: 4, near: 16 }, "JK wants to meet a fan", holo(
        ["jimmy", "You noticed the edit! Nobody notices the edit!"],
        ["jimmy", "Come alone. I want your face when you see the new one."])),
      { ...black(["jimmy", "You came alone! Good. Sit. No, that one. It tilts."], ["david", "What's that in your ha..."]), sound: "shock", seen: { room: "studio", wants: "comes" } },
      { ...enter("studio", "Wake up"), auto: true },
      { ...within("studio",
        ["jimmy", "There he is! Sit still. The straps are only so that you sit still."],
        ["jimmy", "James Norris, the last minute. You have seen it a hundred times. I cut you into it."],
        ["david", "Take it off me. I don't want it."],
        ["jimmy", "Nobody notices the edit! You did. So this one I made for you. Do not blink."]), use: "chair" },
      { ...enter("reel", "Get it off"), auto: true, sound: "needles" },
      { ...touch("reel", "end", "Walk. It only plays forwards"), ...over(
        ["jimmy", "Home. I always start them at home. It makes the rest worth more."],
        ["jimmy", "The crash! I would not cut one frame of the crash."],
        ["jimmy", "The girl. The crew. The funny one! You see where this goes?"],
        ["jimmy", "It goes where all of them go."]), past: [2, -7.5, -16.5, -25] },
      { ...within("reel",
        ["david", "That's me."],
        ["jimmy", "That is the last shot. I do not have it yet. You will not make me wait long."]), use: "self" },
      { ...enter("studio", "Get it off"), auto: true, sound: "torn" },
      { ...within("studio",
        ["david", "Get it off me! Get it off!"],
        ["lucy", "It's off. David, it's off. It was never real. Look at me."],
        ["lucy", "Two Militech drones, and they have seen me. Everything in here hangs on one box."]), use: "wakes" },
      touch("studio", "breaker", "Pull the power before they fire"),
      { ...within("studio",
        ["jimmy", "Not the light! Fine, fine! Tanaka. You want Tanaka? He buys everything I make."],
        ["dorio", "Then you call him. Now. Nicely."],
        ["jimmy", "That spine is going to eat you, boy. They all think they are the special one."],
        ["jimmy", "I have them all on tape."]), use: "talks", sound: "power" },
      touch("studio", "tape", "Something on his shelf has your name on it"),
      { ...black(["lucy", "Footsteps. Behind the shelves, all of you."], ["jimmy", "Places, everybody! This one we keep."]), seen: { room: "studio", wants: "talks", shots: [
        { at: [5.0, 1.45, 1.6], to: [3.6, 1.5, 1.0], fov: 34 },
        { at: [5.3, 1.3, 2.0], to: [5.68, 1.78, -0.3], fov: 50 }] } },
      { ...within("studio",
        ["tanaka", "Kurosaki. You said that it was finished."],
        ["jimmy", "It is! My best! And the star of it is standing right behind you."],
        ["tanaka", "Martinez. You put my son in a clinic. The company has been looking for you ever since."],
        ["david", "Your son? ...You're Katsuo's dad."],
        ["dorio", "Hands, suit. Up where I can see them."],
        ["tanaka", "My hands? By all means."]), use: "tanaka" },
      { ...within("studio", ["maine", "DOWN! Everybody down!"]), use: "needles", sound: "pins" },
      { ...within("studio",
        ["jimmy", "Don't... cut. Keep... rolling."],
        ["david", "He's smiling. Why is he smiling at me?"],
        ["maine", "His Trauma Team is three minutes out, and it isn't coming for us. Grab the suit. Move!"]), use: "dies" },
      { ...black(["david", "It wasn't even meant for him."], ["david", "Thirty-two of us on his shelf, and he got the last shot after all."]), to: "kabuki", seen: { room: "studio", wants: "dies", shots: [
        { at: [2.75, 1.5, 1.85], to: [4.15, 1.56, 2.35], fov: 32 },
        { at: [-3.25, 1.5, -1.05], to: [-6.4, 1.62, -1.2], fov: 44 }] } },
      call(["maine", "We have Tanaka. Get back here, both of you."]),
    ],
  },
  {
    id: "fire", title: "Girl on Fire", line: "Maine is not well",
    steps: [
      light("dusk"),
      go("crew", "Go and see Maine"),
      talk("crew",
        ["maine", "I'm fine. It's just loud in here."],
        ["dorio", "He hasn't slept in four days. Don't tell him I told you."],
        ["dorio", "We have Tanaka in a hole in Santo Domingo, and every badge in town wants him. Clear us a road."]),
      gig("dorio", "Clear the road for Dorio"),
      call(["dorio", "He hit Kiwi. He doesn't know he did it."], ["dorio", "The jammer is dead. They know where we are. Get Lucy out of here, and then come back for us."]),
      go({ at: [300, 1], high: 4, near: 18 }, "Go back for Maine and Dorio", holo(
        ["dorio", "Maine, look at me. Look at ME. Baby. Put it down."],
        ["dorio", "Hold still. One more of these and you'll know me."])),
      { ...black(["maine", "Dorio?"], ["maine", "Dorio. Get up."]), sound: "shots", seen: { room: "end", wants: "alone" } },
      { ...enter("end", "Find them"), auto: true },
      touch("end", "maine", "Get to Maine"),
      { ...within("end",
        ["maine", "Keep it down. She's sleeping."],
        ["david", "Maine. They're on the stairs. We have to go."],
        ["maine", "Who's that? Who ARE you?"],
        ["david", "It's David. It's the kid."]), use: "lost" },
      { ...within("end",
        ["maine", "Kid. Ha. Come and look at this road."],
        ["david", "There's no road, Maine."],
        ["maine", "I ran it every night. I never once saw the end of it. There it is."],
        ["maine", "This is as far as I go. You keep running. Don't look at me. Run."]), use: "sees" },
      { ...touch("end", "out", "Run"), sound: "maxtac" },
      { ...within("end", ["maine", "There she is."], ["maine", "Hey, baby. You waited."]), use: "end" },
      { ...black(["david", "His arm was on the seat beside me. I don't remember taking it."], ["lucy", "Don't talk. Just drive."]), to: "h4", sound: "boom" },
      light("night"),
      say(["rebecca", "So. What now?"], ["david", "Now we work."]),
    ],
  },
  {
    id: "stronger", title: "Stronger", line: "David runs it now",
    steps: [
      go("workshop", "Get the car ready at the workshop"),
      { do: "shop", stop: "workshop", goal: "See what your money buys" },
      go("crew", "Rebecca has an idea"),
      talk("crew",
        ["rebecca", "Everybody thinks we're finished. Let's be so loud they hear it in the towers."],
        ["david", "That's the whole plan?"],
        ["rebecca", "It's a very good plan."]),
      gig("rebecca", "Make some noise for Rebecca"),
      go("doc", "Get more chrome from Doc", over(
        ["lucy", "Your hand was shaking last night."],
        ["david", "It was cold."],
        ["lucy", "It is never cold here."])),
      talk("doc",
        ["doc", "Again? You're more metal than boy."],
        ["david", "I can take it. I'm not like the rest of them."],
        ["doc", "They all say that. I have a drawer full of them."],
        ["doc", "Take these. Two a day. When two stops working, don't come here."]),
      call(["faraday", "Mister Martinez. Maine left something of mine unfinished. Perhaps you finish things."]),
    ],
  },
  {
    id: "stay", title: "Stay", line: "What Lucy will not say",
    steps: [
      go("roof", "Lucy is on the roof", { up: true }),
      talk("roof",
        ["lucy", "You could stop. We have most of it already."],
        ["david", "One more job. The big one."],
        ["lucy", "Maine said that."]),
      go("faraday", "The big one. Faraday, on the plaza", over(
        ["lucy", "Faraday. Out of everybody in this city."],
        ["david", "He pays what we are missing."],
        ["lucy", "Ask yourself what he is missing."])),
      talk("faraday",
        ["faraday", "Mister Martinez. I pay people to be fast. You, I would pay to be punctual."],
        ["david", "What's in the boot?"],
        ["faraday", "Something two men on motorcycles want very much."]),
      gig("faraday", "Lose the riders"),
      call(["kiwi", "David. Faraday has one more for us. A convoy, out in the Badlands."], ["david", "Is Lucy with you?"], ["kiwi", "...She said that she wanted to walk. Go to the crew. We leave tonight."]),
    ],
  },
  {
    id: "humanity", title: "Humanity", line: "One more job",
    steps: [
      light("dusk"),
      go("crew", "Rebecca is waiting where the crew always waited", over(
        ["david", "Lucy isn't picking up."],
        ["david", "One job. Then the ticket. Then she can shout at me all she likes."])),
      talk("crew",
        ["rebecca", "You took six of those. I can count, David."],
        ["david", "Don't tell Lucy."],
        ["rebecca", "I won't. If you tell me when it gets bad. Not after. When."],
        ["david", "It's only one more job, Rebecca."]),
      { ...black(["falco", "One truck. Six escorts. Nobody rides like that for scrap."], ["rebecca", "Then let's see what's in it!"]), sound: "shots", seen: { room: "truck", wants: "found" } },
      { ...enter("truck", "See what they were guarding"), auto: true },
      { ...within("truck",
        ["kiwi", "No lock. No driver. It was open before I touched it."],
        ["falco", "I don't care for a door that opens by itself."],
        ["rebecca", "Uh, guys? I think that it's looking at us."]), use: "found" },
      touch("truck", "skeleton", "Go up to what is at the end of it"),
      { ...within("truck",
        ["falco", "Militech! All of it! Tanks, birds, from both sides!"],
        ["lucy", "David, it's me. Put it on. It's the only way that any of you get out."],
        ["david", "Lucy? Where are you? How do you know what's in here?"],
        ["lucy", "Trust me. Put it on, David."]), use: "call", sound: "ring" },
      touch("truck", "wear", "Put the Cyberskeleton on"),
      { ...black(["david", "It's cold. It's so heavy."], ["david", "And I can hear everything."]), sound: "needles", seen: { room: "truck", wants: "worn", use: "worn" } },
      { ...enter("badlands", "Get up"), auto: true },
      { ...within("badlands",
        ["militech", "Hold it there! What is that? What IS that?"],
        ["david", "Heavy."]), use: "on" },
      { do: "crush", room: "badlands", count: MANY, goal: "Crush Militech", past: [1, 7, 14, 21], ...over(
        ["rebecca", "Did you SEE that? Falco! He only looked at them!"],
        ["falco", "Tanks. A whole pull for those, son. Don't let go early."],
        ["rebecca", "David? You're laughing. Why are you laughing?"],
        ["falco", "Becca. I don't believe that he can hear you."]) },
      { ...within("badlands",
        ["rebecca", "Stop! They're all dead! There's nobody left, David, STOP!"],
        ["rebecca", "Look at me. Hold still. Say my name."],
        ["falco", "Give him the other one, too. Quick."],
        ["david", "Re... Rebecca."],
        ["rebecca", "Again."]), use: "after" },
      call(["faraday", "Splendid numbers, Mister Martinez. Miss Kushinada did not call you. I did, with her voice."], ["faraday", "She is on her way up Arasaka Tower. Kiwi sends her regrets."], ["david", "I'm coming for her."]),
      { ...black(["falco", "It folds. Some. I'll have it in the back, right behind you."], ["rebecca", "And I'm coming. Don't say no."], ["david", "No."], ["rebecca", "I said don't!"]), to: "kangtao", seen: { room: "badlands", wants: "after" } },
      go({ at: [1.85, -430], high: 5, near: 18 }, "Arasaka's court", holo(
        ["david", "I can hear all of them. Every window."],
        ["rebecca", "Then listen to me. Only me. Left. Right. Breathe."])),
      { do: "fight", who: "arasaka", count: 4, at: [6, -455], goal: "Get through Arasaka's guards" },
      say(["rebecca", "That's the front door. Go. I'll hold it."]),
    ],
  },
  {
    id: "moon", title: "My Moon My Man", line: "Get her out",
    steps: [
      { ...black(["falco", "She's at the top. A hundred and twenty-four floors, and the lift is theirs."], ["david", "I'm not taking the lift."]), sound: "glass", seen: { stop: "court", shots: TOWER_C } },
      { ...enter("tower", "Get to Lucy"), auto: true },
      { do: "crush", room: "tower", count: MANY_T, goal: "Get through to Lucy", past: [1, 5], ...over(
        ["lucy", "David! Behind the pillars! Both sides!"],
        ["faraday", "Do be careful, Mister Martinez. She is not paid for yet."]) },
      { ...within("tower",
        ["faraday", "One netrunner. One prototype, tested. I believe that we agreed on a seat at the table."],
        ["douglas", "We agreed on data. You bring us a girl and a broken window. There is no seat."],
        ["faraday", "Do you know what she COST me? I have waited eleven years for that chair!"],
        ["lucy", "David. Not them. Look at me. Do you know who I am?"],
        ["david", "You're Lucy. You're the one who's going to the Moon."]), use: "faraday" },
      { ...within("tower",
        ["faraday", "My leg! Shoot him! Why does nobody shoot him?"],
        ["smasher", "So that is who has my frame on. A boy. They built it for me, and I sent it back."],
        ["david", "Lucy. Hold on to me. Don't look down."]), use: "smasher", sound: "slam" },
      { ...black(["lucy", "David, that's a WINDOW!"]), sound: "glass", seen: { room: "tower", wants: "smasher" } },
      { ...enter("fall", "Hold on"), auto: true },
      { ...within("fall",
        ["lucy", "David! We're falling! David, do something!"],
        ["david", "Mom? Look. I'm on top of it. I got all the way to the top."],
        ["lucy", "No. Come back. It's me. It's Lucy. Stay here with me."],
        ["david", "...Lucy. I only wanted to get you up there."],
        ["lucy", "I never needed the Moon, you idiot. I needed somebody to show it to."]), use: "fall" },
      { ...black(["falco", "He set it down like a cup of coffee. Get in! Both of you!"], ["rebecca", "I'm glad that you have her back. For you, I mean."], ["rebecca", "Hey. What's that? Up there?"]), seen: { stop: "court", wants: "before", shots: BEFORE_C } },
      { ...black(["lucy", "Becca? BECCA!"], ["falco", "Don't look. Get her in the car, David. Now."]), to: "court", sound: "boom", seen: { stop: "court", wants: "after", shots: AFTER_C } },
      go("court", "Adam Smasher is on the steps"),
      say(["smasher", "You broke my frame, boy. Now I break you."], ["lucy", "David! Don't stand there. Drive!"]),
      gig("smasher", "Get Lucy out alive"),
      say(["lucy", "Slow down. Nobody's behind us. David. Slow down."], ["david", "I promised you something."]),
      { do: "pay", stop: "roof", goal: "Buy Lucy's ticket" },
      go("roof", "Take her up to the roof", { up: true }),
      talk("roof",
        ["lucy", "One ticket. You only bought one."],
        ["david", "It was always one. Go and see it for me."],
        ["lucy", "Sit with me. Just until it goes down."]),
      { ...black(["lucy", "Three days up. Nobody on board said very much."], ["lucy", "I had the window."]), seen: { room: "moon", shots: [
        { at: [0, 3.2, 6], to: [-26, 17, -30], fov: 46 },
        { at: [0, 3.2, 6], to: [-10, 16, -30], fov: 34 }] } },
      { ...enter("moon", "Walk to the edge"), auto: true },
      touch("moon", "him", "Walk to the edge"),
      { ...within("moon", ["lucy", "You were right. It is quiet."], ["lucy", "You should see this."]), use: "sit" },
      { do: "ending" },
    ],
  },
];

/** Who speaks that is not somewhere to be found (people.js has the rest). */
export const VOICES = {
  gloria: "Gloria", katsuo: "Katsuo", academy: "Arasaka Academy", trauma: "Trauma Team", psycho: "The man up there", suit: "Somebody in a suit",
  teacher: "The teacher", falco: "Falco", jimmy: "Jimmy Kurosaki", tanaka: "Tanaka", militech: "Militech", douglas: "Douglas", claire: "Claire Russell", rogue: "Rogue Amendiares", emmerick: "Emmerick Bronson", merc: "A merc",
};
/** Whoever comes to buy the ticket `short` of what it costs is not sent away. */
export const lent = (short) => [
  ["falco", `You are ${short.toLocaleString("en-US")} short. I know. I have it here.`],
  ["david", "Falco. I can't take that."],
  ["falco", "Maine would have. Go on. She is waiting."],
];
/** The last chapter that may be played: the one after all that are over. */
export const reachedOf = ({ chapter, done }) => Math.min(CHAPTERS.length - 1, Math.max(chapter, ...done.map((id) => CHAPTERS.findIndex((c) => c.id === id) + 1)));

/** The light at a step: what the last step before it that changed it made it. */
export function lightAt(chapter, step) {
  const before = [...CHAPTERS.slice(0, chapter).flatMap((c) => c.steps), ...(CHAPTERS[chapter]?.steps.slice(0, step + 1) ?? [])];
  return before.findLast((s) => s.do === "light")?.to ?? "night";
}

/** What each chapter pays when it is over. */
export const CUT = 2500;

/** How long a line is up, seconds. */
export const reads = (text) => Math.min(6.5, Math.max(2.1, 1.1 + text.length * 0.058));

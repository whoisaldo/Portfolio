// src/data/projects.js: single source of truth for project content.
//
// Every claim here is backed by docs/PROJECT_CONTEXT.md, which records a
// line-by-line audit against source code, live sites and the GitHub API.
// Read it before editing any copy. Three rules carried over from that pass:
//   1. Never cite Exerly's landing-page stats or testimonials: both are
//      hardcoded fiction in that repo, not telemetry.
//   2. Never restore EternalMonitor's "<30ms latency": no benchmark exists.
//   3. EternalExchange is a ProjectE "spin-off", never a "port".
//
// `why` is the first thing a reader sees on a card and at the top of the case
// study, and every one of them is Ali's own sentence, lifted out of the
// terminal's `funfact` / `interests` output, or out of the "Problem:" line the
// entry already carried. It says why the thing exists. `description` still
// carries the what, below it. If a project ever needs a new `why`, write it the
// way these are written: first person, one concrete detail, no build-up.
//
// `accent` used to be sampled from each project's own key-art plate: the
// dominant chromatic hue after excluding the violet rim light all eight plates
// share. That was a real derivation and it stopped meaning anything the moment
// the site's chrome stopped being violet: eight sampled violets under a yellow
// interface read as leftovers from the previous design.
//
// It carries information now instead. Volt means the thing is running today;
// fuchsia means it is still being built. Seven of the eight are live, so the
// grid reads mostly yellow with one magenta exception, and the exception is
// the point: a reader can see which projects are shipped without reading a
// single status flag. Derived from `status` directly below each one, so the
// two can never disagree.

// `logo`, `stars`, `badge`, `pitch`, `sections` and `metrics` are what the
// front site's page and homepage row read for the three products on the
// homepage; a page without any of them is drawn without that part. So is
// `releaseNotes`, the newest changes from a product's release notes on
// GitHub, which only Clawtrate and Eternal Monitor have.

// `sideband: true` marks a project that ships under Sideband, the studio Ali
// co-founded, and that he built: he is the main contributor in each one's
// repository. The front site prints one line for it (StudioLine in
// src/front/parts.jsx); the playground ignores it.

// Every `images[]` entry below is an encoded variant set rather than a bare
// URL: `{ src, width, height, avif, webp, thumb, lqip, lqipKey }`. The source
// PNGs were replaced by AVIF/WebP (plus a mozjpeg fallback for key art) by
// `npm run images`; see scripts/optimize-images.mjs for the encoder settings
// and src/data/images.js for the generated map. Render them through
// <Picture> / <ProjectImage>, not a bare <img src>.
import { img } from "./images";
// Eternal Monitor's stars, forks, releases and downloads, and every
// product's stars, refreshed daily by scripts/github-snapshot.mjs.
import github from "./github.json";
import { readableNotes } from "./release-notes";
import moopsMark from "../assets/Products/moops.svg";
import sidebandMark from "../assets/Sideband/SidebandMark.png";
import sbHeroWebm from "../assets/SidebandStudio/HeroLoop.webm";
import sbHeroMp4 from "../assets/SidebandStudio/HeroLoop.mp4";
import exchangeMark from "../assets/Products/eternal-exchange.svg";
import exerlyMark from "../assets/Products/exerly.webp";
// The 2.0 brand, demo and site captures from the project's own web build.
import erpLogoSvg from "../assets/Products/eternal-rich-presence.svg";
import erpWebm from "../assets/EternalRichPresence/showcase.webm";
import erpMp4 from "../assets/EternalRichPresence/showcase.mp4";
import erpPoster from "../assets/EternalRichPresence/PosterV2-1600.webp";
import erpThumb from "../assets/EternalRichPresence/PosterV2-320.webp";
import erpWeb from "../assets/EternalRichPresence/SiteV2-1600.webp";
import erpWebThumb from "../assets/EternalRichPresence/SiteV2-320.webp";
import erpGuide from "../assets/EternalRichPresence/SetupV2-1600.webp";
import erpGuideThumb from "../assets/EternalRichPresence/SetupV2-320.webp";
// The product loops, imported so each file is emitted under a name that
// carries a hash of its contents, and a replaced clip is never served stale
// beside a new poster. Importing one only gives its address; nothing fetches
// it until a page puts it on a <video>.
import emHeroWebm from "../assets/EternalMonitor/HeroLoop.webm";
import emHeroMp4 from "../assets/EternalMonitor/HeroLoop.mp4";
import ctHeroWebm from "../assets/Clawtrate/HeroLoop.webm";
import ctHeroMp4 from "../assets/Clawtrate/HeroLoop.mp4";

const LIVE = "#fcee0a";
const BUILDING = "#ff2e88";

const count = (n) => n.toLocaleString("en-US");
// Joined with no-break spaces, so a date in a label never breaks inside it.
const shortDate = (iso) =>
  new Date(`${iso}T00:00:00Z`)
    .toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" })
    .replace(/ /g, "\u00a0");
const monitor = github.eternalMonitor;
/** A product's stars from the snapshot, or null when it has none for it. */
const starsOf = (repo) => github.products?.find((p) => p.repo.toLowerCase() === repo.toLowerCase())?.stars ?? null;
/** A product's latest release and the newest changes in its release notes,
 *  from the snapshot, for "Latest changes" on its page; or null when it has
 *  none the page can read (release-notes.js). */
const releaseNotesOf = (repo) =>
  readableNotes(github.products?.find((x) => x.repo.toLowerCase() === repo.toLowerCase()), repo);
/** The stars metric, or nothing, so a page without them leaves no gap. */
const starsMetric = (repo) => {
  const stars = starsOf(repo);
  return stars === null ? [] : [{ label: "GitHub stars", value: count(stars) }];
};

// How the page names the studio's repositories; any other is named as its
// repository is, with spaces for hyphens.
const REPO_NAMES = { EternalMonitor: "Eternal Monitor", clawtrate: "Clawtrate", gossip: "Gossip" };
/** The stars on every public repository of the studio's that is not a fork or
 *  archived, from the snapshot: the sum, how many repositories that is, and
 *  each one that has any, most first. Null when the snapshot has none. */
const studioStars = () => {
  const s = github.studioStars;
  if (!s) return null;
  const nameOf = (repo) => REPO_NAMES[repo] ?? repo.replace(/-/g, " ");
  return {
    total: s.total,
    repositories: s.repositories,
    repos: s.repos.filter((r) => r.stars > 0).map(({ repo, stars }) => ({ name: nameOf(repo.split("/")[1]), url: `https://github.com/${repo}`, stars })),
  };
};

// Key art: generated device-mockup plates, 3:2 (1536x1024). Each is a
// photorealistic shot of the real product running on real hardware; the
// genuine screenshot is passed to the generator so the screen shows actual UI,
// never invented interface. Regeneration recipe: docs/mock.sh + docs/post.sh.
const kaSideband = img("KeyArt/KeyArt_Sideband");
const kaExerly = img("KeyArt/KeyArt_Exerly");
const kaEternalExchange = img("KeyArt/KeyArt_EternalExchange");
const kaMoops = img("KeyArt/KeyArt_Moops");
const kaEternalMonitor = img("KeyArt/KeyArt_EternalMonitor");
const kaERP = img("KeyArt/KeyArt_EternalRichPresence");
const kaFace = img("KeyArt/KeyArt_FaceAnalytics");
const kaSignatureCuts = img("KeyArt/KeyArt_SignatureCuts");

// Moops: moopsbooks.com (captured live, 2026-07)
const moopsLanding = img("MoopsBookStore 2/moopsbooks_Landing2026");
const moopsBrowse = img("MoopsBookStore 2/moopsbooks_Browse2026");

// Exerly Fitness: web captured live 2026-07; iOS shots from the device build
const exerlyLanding = img("ExerlyFitness/ExerlyWebLanding2026");
const exerlyDayLog = img("ExerlyFitness/ExerlyWebDayLogged2026");
const exerlyFeatures = img("ExerlyFitness/ExerlyWebFeatures2026");
const exerlyIOSWeb = img("ExerlyFitness/ExerlyWebIOS2026");
const exerlyiOS1 = img("ExerlyFitness/ExerlyFitnessPhoneView1");
const exerlyiOS2 = img("ExerlyFitness/ExerlyFitnessPhoneView2");
const exerlyiOS3 = img("ExerlyFitness/ExerlyFitnessPhoneView3");

// EternalExchange: eternalexchangemod.com
const eeLanding = img("EternalExchange/EternalExchangeLanding");
const eeEMC = img("EternalExchange/EternalExchangeEMCValues");
const eeHowItWorks = img("EternalExchange/EternalExchangeHowItWorks");
const eeFeatures = img("EternalExchange/EternalExchangeFeatures");
const eeInstall = img("EternalExchange/EternalExchangeInstall");

// Signature Cuts 413
const sigCutsWeb = img("SignatureCuts/SignatureCutsWebView");
const sigCutsPhone = img("SignatureCuts/SignatureCutsPhoneView");

// The three products on the homepage show the product as it is today, in
// captures the product or the studio already publishes, each checked against
// the current app before it went in. `shots` is that list for the front
// site's page, in order, the first one large; each has a caption (`label`)
// and its own alt text. For the two that are also boards in the playground,
// `images` is the same list behind the key art, because that is the shape
// the playground reads.
//
// Clawtrate and Eternal Monitor lead with a short silent loop instead
// (`film`), and their shots carry a `title` and a `caption`. A shot can be a
// loop too (`video` in place of `image`). Titles, captions and alt texts are
// the words of each set's manifest, made with the media. The
// videos are in src/assets/ beside their stills, imported as they are, and
// their posters, the exact first frames, go through the image pipeline. The playground reads `images` only,
// so it never shows a video.

// The beta activity and terminal are retained for comparison.
const erpDiscord = img("EternalRichPresence/EternalRichPresenceDiscordProfileView");
const erpCard = img("EternalRichPresence/EternalRichPresenceDiscordCard");
const erpTerminal = img("EternalRichPresence/EternalRichPresenceTerminal");
const erpFilm = {
  webm: erpWebm, mp4: erpMp4, width: 1920, height: 1080,
  poster: { src: erpPoster, thumb: erpThumb, width: 1920, height: 1080 },
  title: "Listening together on Discord · 2.0 preview",
  caption: "A demo of the new activity card. The 2.0 source shows the song, its progress and a Join button. The downloadable beta still shows Playing.",
  alt: "Demo of a Discord profile listening to Party With The Boys by Don Toliver, with cover art, elapsed time and a Join button.",
};
const erpLogo = { src: erpLogoSvg, width: 1024, height: 1024 };

// Eternal Monitor v0.4.0 beta (410f68c), made on 2026-12-25: the Windows and
// Mac app drawn by its own GUI test harness, the iPad and iPhone app in the
// iOS Simulator through its own previews, with made-up computers and buttons,
// which every caption calls demo data. The loop is a drawn desk with the real
// app windows on its two computers.
const emPoster = img("EternalMonitor/HeroPoster");
const emLogo = img("Products/EternalMonitorIcon");

// Clawtrate v0.2.239, made on 2026-12-25: its own engine and web host, the
// interface the Mac app loads, with an invented shop and agents that follow a
// script. The loop is one run, photographed frame by frame on a slowed clock;
// the screens are a 1440 by 900 window at 2x, each a crop for the page that
// opens the whole window in the viewer, as Eternal Monitor's do. The logo is
// the repository's assets/brand/logo.png.
const ctPoster = img("Clawtrate/HeroPoster");
const ctLogo = img("Products/ClawtrateLogo");

const emFilm = {
  webm: emHeroWebm,
  mp4: emHeroMp4,
  poster: emPoster,
  width: 1920,
  height: 1200,
  // Both screens of each pair sit in the centre 4:3, so a phone shows that.
  crop: "4/3",
  title: "Windows that move from one screen to the next",
  caption: "A window goes from a Mac to an iPhone, then from a PC to an iPad. The desk is drawn for this demo, and the Eternal Monitor windows on it are the real app.",
  // On the poster, the loop's first frame, so it describes that frame alone.
  alt: "A drawn desk with a PC monitor and an iPad on a stand beside it. EternalMonitor on the PC says iPad Pro is your second screen, and a document called Night coast is open on the iPad. A demo, not a photograph.",
};

// Each screen shows a tight crop of its capture on the page (`image`, with
// the alt text for that crop) and opens the whole picture in the viewer
// (`full`, with its own alt text).
const emShots = [
  {
    image: img("EternalMonitor/ArrangeIpadInline"),
    title: "Put the iPad where it stands",
    caption: "Drag the iPad to the side it stands on, and windows cross at that edge. The names are demo data.",
    alt: "The arrangement at the top of EternalMonitor's window: a small iPad being dragged to the left of a monitor, with dashed places above, below and to the right, and under it iPad Pro is your second screen. Demo data.",
    full: {
      image: img("EternalMonitor/ArrangeIpad"),
      alt: "EternalMonitor's window on Windows. At the top an iPad is being dragged to the left of the monitor. Below: iPad Pro is your second screen, an iPad settings button, the choices Second screen, Mirror and Graphics tablet, then Sound on iPad, Turn upright, Text size and Disconnect. Demo data.",
    },
  },
  {
    image: img("EternalMonitor/MacAndIphoneInline"),
    title: "A Mac with an iPhone as its second screen",
    caption: "The Mac app has the same window, here with an iPhone connected over Wi-Fi. The names are demo data.",
    alt: "EternalMonitor on a Mac, connected over Wi-Fi: a screen named MacBook Pro with an iPhone lying on its side to the right, the line Your iPhone is your second screen, and the choices Second screen and Mirror. Demo data.",
    full: {
      image: img("EternalMonitor/MacAndIphone"),
      alt: "The whole window of EternalMonitor on a Mac: MacBook Pro with an iPhone to its right, Your iPhone is your second screen, a Device settings button, the choices Second screen and Mirror, then Sound on Mac, Text size and Disconnect. Demo data.",
    },
  },
  {
    image: img("EternalMonitor/IpadControlsInline"),
    title: "Change it from the iPad",
    caption: "The handle at the top of the picture opens the mode, sound, keyboard, position and text size. The desktop behind it and the numbers are demo data.",
    alt: "A dark panel over a desktop on the iPad: Second screen is chosen beside Mirror and Graphics tablet, then Sound on your PC, Keyboard hidden, Upright and Position right of PC, three text sizes, Desk PC with strong Wi-Fi, Settings and Disconnect. Demo data.",
    full: {
      image: img("EternalMonitor/IpadControls"),
      alt: "The iPad's whole screen as a second screen: a document called Night coast on a painted lake, the panel with the modes and settings open over it, and a small bar in the corner with frames a second, delay and Wi-Fi. The desktop and the numbers are demo data, not a measurement.",
    },
  },
  {
    image: img("EternalMonitor/IpadButtonsInline"),
    title: "The iPad as buttons",
    caption: "Deck fills the iPad with buttons for sound, music, programs, shortcuts and OBS. These buttons are demo data.",
    alt: "The iPad full of buttons: volume at 60%, a muted microphone, a music player on Night coast, Browser, Notes, Paint, Mail, Photos and Files, and on the second page Go live, Record, Camera, Desk scene, Full screen, Chat, Copy, Paste, Undo, Save, Search and Calendar. Demo data.",
    full: {
      image: img("EternalMonitor/IpadButtons"),
      alt: "The iPad's whole screen as Deck, connected to Desk PC: two pages of buttons side by side, sound, music and programs on the left, recording, shortcuts and a calendar on the right. Demo data.",
    },
  },
  {
    image: img("EternalMonitor/IphoneButtonsInline"),
    title: "The same buttons on an iPhone",
    caption: "Deck on an iPhone, for a PC or a Mac. These buttons are demo data.",
    alt: "The top of Deck on an iPhone connected to Desk PC: the volume at 60% with minus and plus, a muted microphone, and a music player on Night coast by The Harbour. Demo data.",
    full: {
      image: img("EternalMonitor/IphoneButtons"),
      alt: "Deck filling an iPhone: volume, a muted microphone and a music player at the top, then Browser, Notes, Paint, Mail, Photos and Files. Demo data.",
    },
  },
  {
    image: img("EternalMonitor/ButtonEditorInline"),
    title: "Choose the buttons on the computer",
    caption: "On the computer you drag programs, sound and shortcuts onto the page the phone or tablet shows. The list of programs is demo data.",
    alt: "The Buttons page in EternalMonitor: an iPhone with Volume, Microphone, Music, Browser and Calculator and four empty places, beside a list of programs to add, from Browser to Photos. Demo data.",
    full: {
      image: img("EternalMonitor/ButtonEditor"),
      alt: "The whole Buttons page in EternalMonitor on Windows: the phone's page on the left with five buttons and four empty places, and on the right the tabs Programs, Sound, Shortcuts and More with six programs to drag onto it. An Undo button is at the top. Demo data.",
    },
  },
  {
    image: img("EternalMonitor/IpadConnectInline"),
    title: "Finding the computer",
    caption: "The app looks for the computer on the same Wi-Fi and asks if it is yours. You can also scan its code. The computer is demo data.",
    alt: "Is this your computer? on the iPad, over a card with a picture of a monitor named Desk PC and a Connect button, with Scan the code and It isn't here below. Demo data.",
    full: {
      image: img("EternalMonitor/IpadConnect"),
      alt: "The iPad app's whole screen while it connects: the question Is this your computer?, one card for Desk PC with a Connect button, Scan the code, It isn't here, and a settings button in the corner. Demo data.",
    },
  },
];

const ctFilm = {
  webm: ctHeroWebm,
  mp4: ctHeroMp4,
  poster: ctPoster,
  width: 1920,
  height: 1200,
  // On a phone, the centre 4:3, as Eternal Monitor's loop.
  crop: "4/3",
  title: "Four bots on one sale page",
  caption: "You ask Pilot for a page. It hands out the work, two bots build and write, a third checks, and the page opens in the chat. The app is real, the shop is invented and the bots follow a script.",
  // On the poster, the loop's first frame, so it describes that frame alone.
  alt: "Clawtrate with five bots in the sidebar and Pilot's task Saturday sale page open. Pilot messaged Tinker, Quill and Ward, all three replied, and the finished page is in the chat: Leave with something green, with four potted plants and their prices.",
};

// The bots, the shop and its numbers are invented, and the bots follow a script.
const ctShots = [
  {
    image: img("Clawtrate/HandoffInline"),
    title: "Bots ask each other",
    caption: "Pilot asked three bots for their parts, and Ward's reply is open under its message.",
    alt: "Three lines, Messaged Tinker, Messaged Quill and Messaged Ward, each marked Replied. Ward's is open: Pilot asks it to open the sale page at 390 px and say what breaks, and Ward replies that one price wrapped onto two lines and Tinker fixed it. Below, Pilot says the Saturday sale page is ready.",
    full: {
      image: img("Clawtrate/Handoff"),
      alt: "Clawtrate's whole window on Pilot's task Saturday sale page. The sidebar has Tinker, Pilot, Ward, Quill and Ledger, and an approval that waits for you. In the chat are Pilot's messages to Tinker, Quill and Ward with Ward's reply open, Pilot's answer, and the finished sale page with four plants and their prices.",
    },
  },
  {
    image: img("Clawtrate/ApprovalInline"),
    title: "It asks before it changes something",
    caption: "Tinker found why the checkout was slow and waits for you before it runs the deploy.",
    alt: "The task Slow checkout: you ask Tinker to find out why checkout is slow and fix it. Tinker says it made one query for the whole cart and that checkout went from 1.9 s to 0.3 s on its copy. A card says Tinker wants to run a command, npm run deploy, with Allow and Don't allow, and the line below says Waiting for you.",
    full: {
      image: img("Clawtrate/Approval"),
      alt: "Clawtrate's whole window on Tinker's task Slow checkout, with the request to run npm run deploy in the chat, a bar above the message box saying Tinker wants to run a command, and the same approval at the top of the sidebar under Needs you.",
    },
  },
  {
    image: img("Clawtrate/ProvidersInline"),
    title: "Choose what a bot runs on",
    caption: "A new bot runs on Codex, Claude Code, OpenCode or Kiro, and you choose the model and whether it asks first.",
    alt: "The Runs on step for a new bot named Scout: Codex, Claude Code with a check mark, OpenCode and Kiro, then the model, how hard it thinks, and Ask before changes set to Ask me first, over a Create button.",
    full: {
      image: img("Clawtrate/Providers"),
      alt: "Clawtrate's window with the new bot dialog open over the Routines page: choose the subscription Scout runs on, from Codex, Claude Code, OpenCode and Kiro, its model, how hard it thinks and whether it asks before changes.",
    },
  },
  {
    image: img("Clawtrate/TeamInline"),
    title: "Make them a team",
    caption: "A team has a lead that hands out the work and answers you, and each bot has its own role.",
    alt: "The Set roles step of a new team: Pilot is the lead, messages go through the lead, and the roles are Plans the work and answers you for Pilot, Builds the page for Tinker, and Checks it on a phone and a laptop for Ward.",
    full: {
      image: img("Clawtrate/Team"),
      alt: "Clawtrate's settings on Bot teams with the Set roles dialog open: a lead, Through the lead or Team chat for messages, a role for Pilot, Tinker and Ward, and a line saying each bot keeps its own permissions.",
    },
  },
  {
    image: img("Clawtrate/RoutinesInline"),
    title: "Work on a schedule",
    caption: "Routines give a bot the same job every day or every week.",
    alt: "The Routines page: Is the shop up from Ward every day at 6:30 AM, Yesterday's takings from Ledger every day at 8:00 AM, Package updates from Tinker on Mondays at 9:00 AM and Weekly newsletter from Quill on Thursdays at 3:00 PM, each with its switch on.",
    full: {
      image: img("Clawtrate/Routines"),
      alt: "Clawtrate's whole window on Routines, with the tabs Schedule, Calendar and History, four routines by day from today, December 25, to Thursday, December 31, and two templates below them, Reading roundup and Weekly tidy-up.",
    },
  },
  {
    image: img("Clawtrate/ChartInline"),
    title: "A page instead of a wall of text",
    caption: "Ledger answers with a page it made, and the page opens in the chat. The numbers are invented.",
    alt: "You ask for the autumn takings week by week. Ledger answers that autumn came to $46,510 and that the week of October 26 was the best one, over a page it made with a bar for each of twelve weeks, the highest marked $4,870.",
    full: {
      image: img("Clawtrate/Chart"),
      alt: "Clawtrate's whole window on Ledger's task Autumn takings, with the question, Ledger's answer and its bar chart of twelve weeks in the chat, and the five bots in the sidebar.",
    },
  },
];

const erpShots = [
  {
    image: { src: erpWeb, thumb: erpWebThumb, width: 1440, height: 940 },
    label: "The new website · 2.0 preview",
    alt: "The 2.0 site with the vinyl icon, a Windows download and a Discord activity card using the app icon as cover art.",
  },
  {
    image: { src: erpGuide, thumb: erpGuideThumb, width: 1440, height: 940 },
    label: "Setting up the 2.0 build",
    alt: "The new setup guide walks through downloading the app, opening it and playing a song.",
  },
  {
    image: erpCard,
    label: "What the original beta showed on Discord",
    alt: "Playing EternalRichPresence, Man On The Moon by Kid Cudi with cover art, 1:21 played and an Ask to Join button.",
  },
  {
    image: erpTerminal,
    label: "The tray app connecting to Discord",
    alt: "The Windows console shows the tray app starting, a connection to Discord and three track changes.",
  },
];

// Facial Recognition: the "Regocnition" spelling is the real filename
const facialFront = img("Facial/FacialRecognitionFrontPage");
const facialHappy = img("Facial/FacialRecognitionHappy");
const facialAngry = img("Facial/FacialRegocnitionAngryFace");

// Sideband: sideband.studio, captured live on 2026-12-25 at 1440 by 900 and
// 2x (the projects page a little shorter). The loop is the device in its
// first screen, framed 960 by 600 at 2x: its keys pressed one after another
// and the site's own change between displays, a frame at a time. It leaves
// out two of the six keys, Clawtrate's and Upflow2x's, whose displays that
// day had an old line and an old version number in them.
const sbFilm = {
  webm: sbHeroWebm,
  mp4: sbHeroMp4,
  poster: img("SidebandStudio/HeroPoster"),
  width: 1920,
  height: 1200,
  // The device fits the centre 4:3 whole, so a phone shows that.
  crop: "4/3",
  title: "Choosing a product on sideband.studio",
  caption: "The device on the studio's homepage has a key for each of six products. Four of them are pressed here.",
  // On the poster, the loop's first frame, so it describes that frame alone.
  alt: "The device on sideband.studio, a screen over a row of six product keys and a play button. The first key is pressed, and the screen shows a Windows laptop with an iPad beside it as a second screen, over the words EternalMonitor, Live, Turn your iPad into a second screen for Windows.",
};
const sbLanding = img("SidebandStudio/SidebandLanding2026");
const sbProducts = img("SidebandStudio/SidebandProducts2026");
const sbPeople = img("SidebandStudio/SidebandPeople2026");
const sbProductExerly = img("SidebandStudio/SidebandProductExerly2026");
const sbAbout = img("SidebandStudio/SidebandAbout2026");

export const featuredProjects = [
  {
    slug: "sideband",
    logo: { src: sidebandMark, width: 192, height: 192 },
    title: "Sideband",
    tagline: "independent software studio · sideband.studio",
    why:
      "I want somewhere younger engineers can get mentoring for free as I get better at this. Five of us now, shipping our own products.",
    accent: LIVE,
    status: "live",
    pitch: "The software studio I co-founded in Boston. Five of us ship our own products under its name.",
    // The sum of its repositories' stars, for its chapter and its page.
    studio: studioStars(),
    film: sbFilm,
    description:
      "An independent software studio I co-founded in Boston. Five of us now. We ship our own software and have built apps for two local businesses.",
    // Checked against sideband.studio on 2026-12-25.
    longDescription:
      "What it is: an independent studio that started in Boston in 2025 as two people under the name Eternal Reverse, and became Sideband in September 2026. There are five of us now, working from Boston and Winnipeg. The studio's site lists 16 projects, 14 of our own and 2 apps for local businesses. They span systems engineering (Rust + Swift display streaming), native iOS (SwiftUI + HealthKit), video (a DaVinci Resolve plugin), GPU computing and the web. Eternal Monitor, Upflow2x, EternalExchange, TandemCode, Eternal Summary, hushtype and the Signature Cuts 413 site are live. Clawtrate and Eternal Rich Presence are in beta, and Exerly Fitness is still in development.\n\n" +
      "What I do here: co-founder and lead engineer. I work on Clawtrate, and wrote the Rust host + Swift client behind Eternal Monitor (DXGI capture, hardware H.264, Metal render), the SwiftUI iOS app + Node API behind Exerly Fitness, and most of the studio site itself, which is Next.js 14 with a page for each project and each of us.",
    tech: ["Next.js 14", "TypeScript", "React", "Tailwind CSS", "Framer Motion", "Rust", "SwiftUI", "Node.js"],
    features: [
      "Studio site: Next.js 14, a page for each project",
      "A profile for each of the five of us",
      "A device on the homepage with a key for each of six products",
      "Systems, iOS, video, GPU and web work under one roof",
      "Started in Boston in 2025 as Eternal Reverse, Sideband since September 2026",
    ],
    github: "https://github.com/sidebandstudio",
    moreSource: [{ label: "The studio site's source", href: "https://github.com/sidebandstudio/sideband.studio" }],
    live: "https://sideband.studio",
    images: [kaSideband, sbLanding, sbProducts, sbPeople, sbProductExerly, sbAbout],
    imageLabels: ["Studio Index", "Landing", "Projects", "People", "Project: Exerly Fitness", "Studio"],
    stats: { role: "Co-founder", since: "2025", people: "5" },
  },
  {
    slug: "exerly-fitness",
    logo: { src: exerlyMark, width: 192, height: 192 },
    title: "Exerly Fitness",
    tagline: "web live · native iOS in the wings · exerlyfitness.com",
    why:
      "Every commercial fitness app is paywalled. I wanted a free, open-source one that actually coaches.",
    accent: LIVE,
    status: "live",
    sideband: true,
    description:
      "React 19 on the web, a Node/Express API, an AI coach, and a native SwiftUI iOS client built and waiting on App Store review.",
    longDescription:
      "An npm-workspaces monorepo (apps/api, apps/web, apps/ios) behind one REST backend, so the browser and the phone read the same account and the same data. The AI coach builds its prompt from your real profile: age, weight, goals, logged progress. It does not answer in a vacuum.\n\n" +
      "Where it stands: the web app is live at exerlyfitness.com (GitHub Pages) against an Express API on DigitalOcean. The iOS client is real and written. 71 Swift files, roughly 9k lines, and a 12-step onboarding that computes maintenance calories via Mifflin-St Jeor. It has not shipped to the App Store yet, so the site says 'coming soon' and so do I.\n\n" +
      "Details worth keeping: nutrition lookups fall back FatSecret → Open Food Facts so a barcode scan rarely dead-ends, the API runs on PostgreSQL through one data adapter that every route goes through, and AI usage is capped at 5 credits an hour / 20 a day to keep the bill sane.",
    tech: ["SwiftUI", "React 19", "TypeScript", "Node.js", "Express 5", "PostgreSQL", "Gemini 2.0 Flash-Lite", "HealthKit"],
    features: [
      "51 REST endpoints shared by web + iOS",
      "React 19 web dashboard + admin panel",
      "AI coach on gemini-2.0-flash-lite, 5/hr · 20/day credits",
      "PostgreSQL behind one data adapter",
      "Barcode scanning w/ FatSecret → Open Food Facts fallback",
      "12-step Mifflin-St Jeor onboarding on iOS",
      "Apple Health reads steps + active energy",
    ],
    github: "https://github.com/whoisaldo/Exerly-Fitness",
    live: "https://exerlyfitness.com",
    images: [kaExerly, exerlyLanding, exerlyDayLog, exerlyFeatures, exerlyIOSWeb, exerlyiOS1, exerlyiOS2, exerlyiOS3],
    imageLabels: ["A Logged Day", "Landing", "Dashboard & AI Coach", "Features", "iOS: Coming Soon", "iOS: Welcome", "iOS: 12-Step Onboarding", "iOS: AI Coach"],
    stats: { web: "Live", ios: "Built · pre-App Store", api: "51 endpoints" },
    // The same three for the front site's page, each value short enough to
    // sit in its cell, the context in the label.
    metrics: [
      { label: "Web app", value: "Live" },
      { label: "iOS app, not on the App Store yet", value: "Built" },
      { label: "API endpoints", value: "51" },
    ],
  },
  {
    slug: "eternal-exchange",
    logo: { src: exchangeMark, width: 192, height: 192 },
    title: "EternalExchange",
    tagline: "equivalent-exchange alchemy for Fabric · eternalexchangemod.com",
    why:
      "ProjectE is the canonical equivalent-exchange mod and it is Forge-only. Fabric had nothing comparable, so I built the spin-off, plus a solver that walks Minecraft's whole recipe graph at world load and prices every item in the game.",
    accent: BUILDING,
    status: "pre-release",
    sideband: true,
    description:
      "A 39K-line Minecraft alchemy mod for Fabric 1.21.1. A spin-off of ProjectE with a recipe-graph solver that prices every item in the game at world load.",
    longDescription:
      "'equivalent exchange' is one of the oldest ideas in modded Minecraft. Every item has an energy value (EMC), and once you've learned an item you can break matter down and rebuild it into anything else you know. ProjectE is the canonical take on it, and it's MIT-licensed but Forge/NeoForge-only. Fabric, the other half of the modern modding ecosystem, had nothing comparable.\n\n" +
      "What this is: a Fabric-native spin-off of ProjectE, credited openly in the README and the LICENSE. The interesting part isn't re-listing the alchemy. It is that Fabric does not have the primitives the original assumes. Capabilities, attachments, item handlers, a TOML config spec, fluid stacks, an event bus: none of it exists. So the mod carries its own 2,031-line compatibility layer that reimplements that surface, 9 Mixins standing in for vanilla hooks Fabric never fires, and a networking stack rebuilt on Fabric's PayloadTypeRegistry with a deferred client-receiver install so packets stay loadable on a dedicated server.\n\n" +
      "The EMC solver is the centrepiece: at server start and after every /reload it walks the entire loaded recipe graph and propagates values outward from a seed set, using exact BigFraction arithmetic so fractional intermediates don't drift into rounding errors. Add another mod and its recipes get priced automatically. No patch required. Every value is overridable via custom_emc.json, a datapack, or the TOML config.\n\n" +
      "Status: v1.0.0 pre-release, MIT, a 4.5 MB jar built and attached by CI. Save-compatible with the NeoForge original: knowledge, bags and custom EMC carry across. Original gameplay content beyond the classic set is on the roadmap, not in the jar yet.",
    tech: ["Java 21", "Minecraft 1.21.1", "Fabric Loader", "Fabric API", "Gradle · Loom", "Mixin", "night-config", "Commons Math"],
    features: [
      "Recipe-graph EMC solver runs at world load and /reload",
      "Exact BigFraction arithmetic, no rounding drift",
      "86 items · 21 blocks · 12 block entities",
      "15 GUI screens, incl. 104-slot alchemical bags",
      "2,031-line compatibility layer for Fabric primitives",
      "9 Mixins + accesswidener for hooks Fabric doesn't fire",
      "363 world transmutations · 209 seeded EMC values as datapack JSON",
      "Save-compatible with the NeoForge original",
    ],
    github: "https://github.com/whoisaldo/EternalExchange",
    live: "https://eternalexchangemod.com",
    images: [kaEternalExchange, eeLanding, eeEMC, eeHowItWorks, eeFeatures, eeInstall],
    imageLabels: ["EMC Ladder", "Landing", "EMC Values", "How It Works", "What's in the Mod", "Install"],
    stats: { code: "39,399 LOC · 450 files", content: "86 items · 21 blocks", target: "MC 1.21.1 · Fabric" },
  },
  {
    slug: "moops-bookstore",
    logo: { src: moopsMark, width: 192, height: 192 },
    title: "Moops Bookstore",
    tagline: "a calm place for your reading life · moopsbooks.com",
    why:
      "I was reading more and wanted somewhere to track it with my friends. Goodreads is fine, but it is not ours.",
    accent: LIVE,
    status: "live",
    description:
      "Full-stack social reading tracker: shelves, reviews, clubs and a streak counter, on a MongoDB backend with the Google Books catalogue behind search.",
    longDescription:
      "Readers juggle Goodreads, Amazon and a notes app to track what they're reading, and every one of them is louder than it needs to be.\n\n" +
      "A single MERN app built around the idea that tracking should feel quiet. Search runs against the Google Books catalogue, shelves and reviews are yours, and the activity feed, clubs and leaderboard are opt-in rather than the default surface.\n\n" +
      "Live at moopsbooks.com with JWT-authenticated accounts, a read / reading / streak dashboard, and a warm dark theme that stays out of the way. The source repository is private.",
    tech: ["React", "TypeScript", "Node.js", "MongoDB", "Express", "Google Books API", "JWT"],
    features: [
      "JWT auth + secure sessions",
      "Book search via the Google Books catalogue",
      "Personal shelves & reading tracking",
      "Read / reading / streak dashboard",
      "Clubs, activity feed & leaderboard",
      "Light + dark themes, mobile-first",
    ],
    github: null,
    live: "https://moopsbooks.com",
    images: [kaMoops, moopsLanding, moopsBrowse],
    imageLabels: ["Reading Shelf", "Landing", "What's Being Read"],
    stats: { live: "moopsbooks.com", auth: "JWT", source: "Private" },
  },
  {
    slug: "eternal-monitor",
    title: "Eternal Monitor",
    tagline: "Windows or Mac → iPad or iPhone · eternalmonitor.dev",
    why:
      "I refused to pay $40 for an iPad-as-second-display app that lagged. So I wrote my own.",
    accent: LIVE,
    status: "live",
    sideband: true,
    logo: emLogo,
    stars: starsOf(monitor.repo) ?? monitor.stars,
    badge: monitor.latest.tag,
    pitch: "Turns an iPad or iPhone into a second screen for Windows or Mac, over Wi-Fi or USB.",
    description:
      "A Rust app for Windows and Mac and a native Swift app for iPad and iPhone. The iPad or iPhone becomes a second screen, a mirror or a page of buttons for the computer, and on Windows a drawing tablet too, over Wi-Fi or USB.",
    // The facts were checked on 2026-12-25 against v0.3.9, the 0.4 beta
    // (410f68c), its release notes and eternalmonitor.dev.
    sections: [
      {
        title: "The problem",
        body: "Wireless second-monitor apps either cost a subscription, need a dongle, or buckle the moment the network gets busy.",
      },
      {
        title: "What it does now",
        body: "The desk PC or the Mac and the screen beside it act as one workspace. You drag the iPad to the side it stands on, and windows cross at that edge. It can mirror a monitor instead, be a graphics tablet for a Windows PC, or show nothing but buttons for sound, programs, shortcuts and OBS. On Windows 11 the iPad or iPhone can also be the camera in Zoom, Teams or Discord.\n\n" +
          "If you let them, AI agents such as Claude Code, Codex and Cursor can move the iPad or add buttons, and you can undo what they changed.",
      },
      {
        title: "How it works",
        body: "The computer's side is Rust. It captures the screen through DXGI on Windows and ScreenCaptureKit on a Mac. A PC encodes on NVIDIA NVENC, AMD AMF or Intel Quick Sync, chosen by the graphics cards it finds, with libx264 as the software fallback, and a Mac encodes with VideoToolbox. H.264 by default, HEVC if you ask for it. Each frame goes out as numbered UDP fragments to a SwiftUI app that decodes on VideoToolbox and draws through Metal. A cable carries the same messages. UDP rather than TCP was deliberate. A late packet should not hold up everything behind it.\n\n" +
          "With the 0.4 beta on both sides, the picture, the sound and what you type are encrypted between them.",
      },
      {
        title: "Design details I'd defend",
        list: [
          "H.264 Baseline specifically, because it is the simplest thing for the iPad's decoder to start on.",
          "Fragment counters widened u8 → u16 once frames started exceeding 255 fragments.",
          "On Wi-Fi the iPad asks again for a missing fragment as soon as a later one shows the gap, and gives the repair an 8 to 25 ms window, which pauses for up to 100 ms while traffic stalls.",
          "A keyframe is held and repaired for up to about a second instead of being dropped at that deadline, because on Wi-Fi losing 4 to 22% of its packets each replacement arrived incomplete too.",
          "The bitrate follows the iPad's own reports between 4 and 50 Mbps.",
          "Discovery is mDNS, with manual IP and a QR code as the reliable paths.",
        ],
      },
      {
        title: "Honest status",
        body: "Everything here works today, and there are two downloads. The stable one is for Windows and the iPad: a code-signed installer on GitHub and an app on the App Store. The 0.4 beta adds the Mac, the iPhone, the buttons, the camera and the encryption. I have tested it heavily and over a hundred people use it. The Mac app is signed and notarized, and the iPad and iPhone apps for it are on TestFlight. A Mac or an iPhone needs the beta on both sides.\n\n" +
          "A PC needs Windows 10, version 1809 or later, or Windows 11. Mirroring works on all of those. A second screen is built for Windows 11 and only works on some Windows 10 PCs. A Mac needs an Apple chip and macOS 14 or later, and an iPad or iPhone needs version 17 or later. Drawing with pressure is on Windows. I have not instrumented true glass-to-glass latency, so I don't quote a number for it. It is free, MIT, and the repository lives under Sideband.",
      },
    ],
    // "Break the Wi-Fi" (src/front/WifiFigure.jsx), after the reading: the
    // receiver from 0.3.4 and from 0.3.6, live on the same bad network.
    breakTheWifi: true,
    tech: ["Rust", "SwiftUI", "DXGI", "ScreenCaptureKit", "FFmpeg", "H.264 / HEVC", "VideoToolbox", "Metal", "Opus", "tokio", "mDNS"],
    features: [
      "Windows PC or Mac, with an iPad or an iPhone as the screen",
      "A second screen, landscape or portrait, or a mirror of a monitor",
      "Drag the iPad to where it stands, and windows cross at that edge",
      "Buttons for sound, music, programs, shortcuts and OBS",
      "A graphics tablet for Windows, with Apple Pencil pressure and tilt",
      "Touch, keyboard, trackpad and mouse input back to the computer",
      "Wi-Fi or USB, and plugging in a cable takes over a Wi-Fi session",
      "The iPad or iPhone as a camera for calls on Windows 11",
      "Up to 120 frames a second on an iPad with ProMotion",
      "Fragment repair on Wi-Fi, bitrate between 4 and 50 Mbps",
      "The computer's sound on the iPad, as Opus",
      "Picture, sound and typing encrypted, with the beta on both sides",
    ],
    github: monitor.url,
    live: "https://eternalmonitor.dev",
    releaseNotes: releaseNotesOf("sidebandstudio/EternalMonitor"),
    film: emFilm,
    shots: emShots,
    // The Work deck gets each screen's whole picture, not the page's crop,
    // and shows each one's label under it. A label says what its picture
    // shows, and that what is in it is demo data.
    images: [kaEternalMonitor, ...emShots.map((s) => s.full.image)],
    imageLabels: [
      "Frame Transport",
      "Put the iPad where it stands, demo data",
      "A Mac with an iPhone as its second screen, demo data",
      "Change it from the iPad, demo data, not a live measurement",
      "The iPad as buttons, demo data",
      "The same buttons on an iPhone, demo data",
      "Choose the buttons on the computer, demo data",
      "Finding the computer, demo data",
    ],
    // From the GitHub snapshot, so they are as new as the last deploy.
    metrics: [
      { label: "Release downloads", value: count(monitor.downloads) },
      { label: "Forks", value: count(monitor.forks) },
      { label: `Latest of ${count(monitor.releases)} releases, ${shortDate(monitor.latest.date)}`, value: monitor.latest.tag },
    ],
    stats: { platform: "Rust · Swift", transport: "Wi-Fi or USB · H.264 / HEVC", status: `${monitor.latest.tag} · live` },
  },
  {
    slug: "eternal-rich-presence",
    title: "Eternal Rich Presence",
    tagline: "Apple Music and Spotify on Discord",
    why:
      "Apple Music does not talk to Discord. So I made it talk, over Discord's raw IPC named pipes.",
    accent: LIVE,
    status: "live",
    sideband: true,
    logo: erpLogo,
    film: erpFilm,
    stars: starsOf("sidebandstudio/Eternal-Rich-Presence"),
    badge: "Beta",
    pitch: "Puts what you play in Apple Music or Spotify on your Discord profile, with cover art and Listen Along.",
    description:
      "A Windows tray app that puts what you play in Apple Music or Spotify on your Discord profile, with cover art and a Listen Along link.",
    sections: [
      {
        title: "Why I built it",
        body: "Discord’s Listen Along only works with Spotify. I wanted a friend on Spotify to be able to join a song I was playing in Apple Music.",
      },
      {
        title: "Getting the song onto Discord",
        body: "My Windows tray app reads Apple Music and iTunes through the Windows media session or iTunes COM. For Spotify it uses the Web API. It sends the song, artist and timestamps to the Discord desktop app through pypresence.",
      },
      {
        title: "From the beta to 2.0",
        body: "The first beta showed Playing EternalRichPresence. The 2.0 build shows Listening to, the actual song and a progress bar. The demo above is from the new design. The GitHub download is still the beta. You can build 2.0 from source.\n\nI also changed where the artwork comes from. The app looks for a cover on Spotify or Apple first. If it has to upload a cover, the upload expires in 24 hours. You can turn the artwork off in the tray.",
      },
      {
        title: "The part I'm actually proud of",
        body:
          "In 2.0, the app keeps a second connection to Discord to hear when a friend clicks Join. It opens Discord's IPC named pipes, \\\\.\\pipe\\discord-ipc-0 to 9, directly over ctypes and kernel32, speaks the frame protocol by hand, and subscribes to ACTIVITY_JOIN. It registers eternalrp:// and discord-{client_id}:// under HKCU, so it needs no admin rights, and catches the launch that follows.\n\n" +
          "The join opens the song in Spotify at the same point when it can. If Spotify has no active device or its servers fail, it asks you to try again. Otherwise it falls back to an Apple Music search. That's how an Apple Music listener and a Spotify listener end up in sync. Playing it on someone's Spotify needs Premium.",
      },
    ],
    tech: ["Python 3.11+", "pypresence", "spotipy", "WinRT", "pywin32", "pystray", "Tkinter", "PyInstaller", "Astro"],
    featuresTitle: "In the 2.0 build",
    features: [
      "Apple Music, iTunes and Spotify",
      "A Discord activity with a progress bar and a Join button",
      "An optional 24-hour upload when catalog artwork is missing",
      "Tray controls for cover art, automatic joins and starting with Windows",
    ],
    github: "https://github.com/sidebandstudio/Eternal-Rich-Presence",
    live: "https://eternalrichpresence.dev",
    shots: erpShots,
    images: [kaERP, erpDiscord, erpShots[0].image, erpTerminal, erpShots[1].image],
    imageLabels: ["Now Playing", "Discord Profile", "eternalrichpresence.dev", "Terminal", "Setup Guide"],
    metrics: [
      ...starsMetric("sidebandstudio/Eternal-Rich-Presence"),
      { label: "Latest release, Feb 2026", value: "v1.0.0-beta" },
      { label: "Runs on", value: "Windows 10+" },
      { label: "Source license", value: "GPL-3.0" },
    ],
    stats: { lang: "Python 3.11+", os: "Windows", source: "GPL-3.0" },
  },
  {
    slug: "face-analytics",
    title: "Real-Time Face Analytics",
    tagline: "client-side CV, zero cloud",
    why:
      "Most face-analytics tools ship your webcam frames to a cloud endpoint. This one runs the whole pipeline in the browser. Nothing leaves the machine.",
    accent: LIVE,
    status: "live",
    description:
      "100%-in-browser face + emotion + age/gender detection with TensorFlow.js. No frames leave the device.",
    longDescription:
      "TensorFlow.js + face-api.js running the full inference pipeline client-side. Multi-face detection, 7-emotion classification, age + gender estimation, all in-browser.\n\n" +
      "Real-time performance on consumer hardware; zero data egress.",
    tech: ["React", "TypeScript", "TensorFlow.js", "face-api.js", "Redux Toolkit", "Tailwind CSS"],
    features: [
      "Multi-face detection",
      "Age & gender estimation",
      "7 emotion classes",
      "Analytics over time",
      "100% client-side",
      "No cloud calls",
    ],
    github: "https://github.com/whoisaldo/real-time-face-analytics",
    live: "https://whoisaldo.github.io/real-time-face-analytics/",
    images: [kaFace, facialFront, facialHappy, facialAngry],
    imageLabels: ["Local Inference", "Main", "Happy", "Angry"],
    stats: { engine: "TF.js", privacy: "Local", faces: "Multi" },
  },
  {
    slug: "signature-cuts",
    title: "Signature Cuts 413",
    tagline: "signaturecutschicopee.com",
    why:
      "A barbershop in Chicopee with nothing online, taking every booking by phone. The booking flow compiles into a WhatsApp deeplink, so there is no backend to keep alive.",
    accent: LIVE,
    status: "live",
    sideband: true,
    description:
      "Production marketing + lead-gen site for a Chicopee barbershop. Next.js 14 SSG, static export, WhatsApp-driven booking flow.",
    longDescription:
      "Next.js 14 App Router site with configuration-driven content (team, services, hours, gallery), Framer Motion animations, and a booking flow that compiles form state into a URI-encoded WhatsApp/SMS deeplink. No backend required.\n\n" +
      "Deployed via GH Pages SSG. Bebas Neue + Plus Jakarta Sans typography, glassmorphic 'Quartz' palette, JSON-LD BarberShop schema for local SEO. Premium 'Ali Younes' booking mode supports out-of-hours / at-home appointments.",
    tech: ["Next.js 14", "TypeScript", "Tailwind CSS", "Framer Motion", "LazyMotion", "SSG"],
    features: [
      "Static export to GH Pages (zero backend)",
      "Config-driven content (team / services / hours)",
      "'Book with [Barber]' custom event → form pre-fill",
      "WhatsApp + SMS URI deeplink booking",
      "JSON-LD BarberShop schema for local SEO",
      "Custom 'Quartz' palette + glassmorphism",
    ],
    github: "https://github.com/whoisaldo/SignatureCuts",
    live: "https://signaturecutschicopee.com",
    images: [kaSignatureCuts, sigCutsWeb, sigCutsPhone],
    imageLabels: ["Booking Flow", "Desktop", "Mobile"],
    stats: { stack: "Next 14", deploy: "GH Pages SSG", booking: "WhatsApp" },
  },
];

// Every other board's captures, for its page on the front site: the images
// behind its key art. The generated plates stay the playground's and lead no
// page there.
for (const p of featuredProjects) {
  p.shots ??= (p.images ?? []).slice(1).map((image, i) => ({ image, label: p.imageLabels?.[i + 1] }));
}

// Projects with a page on the front site and nowhere else. The playground
// builds its boards, Work deck, braindance places and cinema from
// featuredProjects, one each, so these stay out of it: an entry there is a
// new board in the city. src/data/work.js gives them their /work/ pages.
export const frontProjects = [
  // Every statement here comes from sidebandstudio/clawtrate at v0.2.239
  // (README, docs/engine-v2.md, docs/decisions.md, the engine's list of
  // released agents, its releases and contributors) or clawtrate.dev, as of
  // 2026-12-25. GitHub Copilot is left out: the README lists it, but a
  // released build does not offer it.
  {
    slug: "clawtrate",
    title: "Clawtrate",
    tagline: "a Mac app for a team of bots · clawtrate.dev",
    accent: BUILDING,
    status: "beta",
    sideband: true,
    logo: ctLogo,
    stars: starsOf("sidebandstudio/clawtrate"),
    badge: "Beta",
    pitch: "A free, open-source Mac app for running your own team of bots.",
    description:
      "A free, open-source Mac app for running your own team of bots on Claude Code, Codex, OpenCode or Kiro, with the accounts you already have. Each bot has its own job, memory and tasks, and they hand work to each other. In beta on the Mac, with an iPhone app on TestFlight.",
    sections: [
      {
        title: "What it is",
        body:
          "You give each bot a job, such as building, writing, checking or keeping the numbers, and you talk to it like you would to a person. Each one has its own instructions, memory, skills and tasks. You choose what it runs on: Claude Code, Codex, OpenCode or Kiro, and Gemini through OpenCode.\n\n" +
          "Bots message each other, so one can take your request, hand out the parts and come back with the result. You can make them a team with a lead and roles, put work on a schedule, and decide what a bot has to ask you about first. A bot can also answer with a page it made, which opens in the chat.",
      },
      {
        title: "How it works",
        body:
          "Clawtrate started as a client for OpenClaw. It has its own engine now. The engine keeps the tasks, files and history on the computer you choose and runs the agent program installed there, signed in with your own account. The sign-in stays with that program, and its rates and limits apply.\n\n" +
          "That computer can be your Mac, or another Mac or a Linux machine you connect over SSH or with a setup code. The Mac app is Electron and React, the iPhone app is Expo, and both talk to the engine. If you have bots in OpenClaw or Hermes you can bring them over, and the originals stay where they are.",
      },
      {
        title: "What is out and what is not",
        body:
          "The Mac app is a beta you can download today, for macOS 13 or later on Apple silicon and Intel. Every build is signed with a Developer ID and notarized by Apple, and new ones come out often. The iPhone app is a beta on TestFlight and pairs with your Mac.\n\n" +
          "Slack and Discord are coming soon and not in the app yet. There is no Windows installer to download right now.\n\n" +
          "It is MIT, built in the open, and includes code ported from OpenClaw and T3 Code, both credited in the repository. It is independent of them, Anthropic and OpenAI. I have written about three quarters of its commits.",
      },
    ],
    tech: ["TypeScript", "React 19", "Electron", "Node.js", "SQLite", "Expo", "Vitest", "Playwright"],
    features: [
      "Bots on Claude Code, Codex, OpenCode or Kiro, with your own accounts",
      "Each bot with its own job, instructions, memory, skills and tasks",
      "Bots that message each other, and teams with a lead and roles",
      "Approvals and questions answered in the chat, or from your iPhone",
      "Routines every day or every week, with a calendar and run history",
      "Pages and charts a bot made, open in the chat",
      "Computer use on a Mac you allow, which you can watch, take over or stop",
      "A weekly token limit for each bot",
      "Other Macs and Linux machines over SSH or with a setup code",
      "Bots brought over from OpenClaw or Hermes",
    ],
    github: "https://github.com/sidebandstudio/clawtrate",
    live: "https://clawtrate.dev",
    releaseNotes: releaseNotesOf("sidebandstudio/clawtrate"),
    film: ctFilm,
    shots: ctShots,
    metrics: [
      { label: "Runs on", value: "macOS 13+" },
      { label: "Builds", value: "Frequent betas" },
      { label: "License", value: "MIT" },
    ],
  },
];

export const otherProjects = [
  { title: "CS3520 · C++", description: "Course work: nested containers, Makefiles, GDB, CLI formatting.", tech: ["C++", "GDB", "Makefile"], github: "https://github.com/whoisaldo/CS3520-Summer-2025" },
  { title: "Password Generator", description: "Configurable password generator across Java and Swift.", tech: ["Java", "Swift"], github: "https://github.com/whoisaldo/Password-Generator" },
  { title: "Grade Calculator", description: "Weighted grade calculator with simple desktop UI.", tech: ["Java", "GUI"], github: "https://github.com/whoisaldo/Grade-Calculator" },
  { title: "BetterAppleMusic", description: "Windows desktop Apple Music client. Electron and MusicKit JS.", tech: ["TypeScript", "Electron", "React"], github: "https://github.com/whoisaldo/BetterAppleMusic" },
  { title: "topchoicerealty", description: "Cross-referencing tool for real estate property listing data.", tech: ["TypeScript", "React"], github: "https://github.com/whoisaldo/topchoicerealty" },
  { title: "VirtualDyno", description: "Virtual dynamometer. Estimates vehicle horsepower and torque.", tech: ["Simulation"], github: "https://github.com/whoisaldo/VirtualDyno" },
  { title: "Lua-Roblox-Commands", description: "Quick utility commands for Roblox game development.", tech: ["Lua", "Roblox"], github: "https://github.com/whoisaldo/Lua-Roblox-Commands" },
];

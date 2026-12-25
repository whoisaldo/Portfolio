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

// Eternal Monitor v0.3.6, made on 2026-12-04 from the tag: the Windows app
// drawn by its own GUI test harness, the iPad app in the iOS Simulator, with
// the harness's fixture data, which every caption calls demo data. The
// Windows stills are a window 900 points wide at 2x, the pairing dialog one
// 1040 wide; the iPad ones are its landscape screen, which the viewer shows
// in the display's own corner shape.
const emPoster = img("EternalMonitor/HeroPoster");
const emLogo = img("Products/EternalMonitorIcon");

// Clawtrate at commit 324f2c6, made on 2026-12-05: its web host, the renderer
// the desktop app loads, against a throwaway OpenClaw gateway with an invented
// workspace. The loop is one real run, replayed frame by frame; the screens
// are a 1440 by 900 window at 2x, each a crop for the page that opens the
// whole window in the viewer, as Eternal Monitor's do. Its film and screens
// are written from the set's manifest by the set script. The logo is the
// repository's assets/brand/logo.png.
const ctPoster = img("Clawtrate/HeroPoster");
const ctLogo = img("Products/ClawtrateLogo");

const emFilm = {
  webm: emHeroWebm,
  mp4: emHeroMp4,
  poster: emPoster,
  width: 1920,
  height: 1200,
  // The window fills the centre 4:3 edge to edge, so a phone shows that.
  crop: "4/3",
  title: "Switching between mirror and second screen",
  caption: "Demo of the Windows app switching an iPad between an extra display and mirroring the PC. Connection data and restart timing are simulated.",
  // On the poster, the loop's first frame, so it describes that frame alone.
  alt: "EternalMonitor's Windows app on its Stream page, streaming to an iPad Pro connected over Wi-Fi as a second screen, with demo data.",
};

// Each screen shows a tight crop of its capture on the page (`image`, with
// the alt text for that crop) and opens the whole picture in the viewer
// (`full`, with its own alt text).
const emShots = [
  {
    image: img("EternalMonitor/StreamSecondScreenInline"),
    title: "The iPad as a second screen",
    caption: "The Stream page while an iPad Pro is connected over Wi-Fi and used as a second screen, with Arrange screens next to the switch. Demo data.",
    alt: "The status card of EternalMonitor's Stream page on Windows: Streaming to iPad Pro, Wi-Fi, Second screen, 1920 × 1080, 60 fps. Use the iPad as is set to Second screen, next to an Arrange screens button, and a note says the iPad is an extra screen you drag windows onto. Below are Frame rate 60 fps, Delay 18 ms and Connection Excellent. Demo data.",
    full: {
      image: img("EternalMonitor/StreamSecondScreen"),
      alt: "EternalMonitor's Windows app on its Stream page. The status card reads Streaming to iPad Pro, Wi-Fi, Second screen, 1920 × 1080, 60 fps, with Use the iPad as set to Second screen and an Arrange screens button. Below are a Connect an iPad card with the PC's address and pairing code, and a Connected iPad card for an iPad Pro with round-trip time, latency, decode rate, loss and audio buffer. Demo data.",
    },
  },
  {
    image: img("EternalMonitor/SettingsResolutionInline"),
    title: "Resolution of the second screen",
    caption: "In Settings, Resolution sets the size of the second screen: the iPad's native size, smaller sizes or common PC sizes. The sizes come from a demo iPad Pro.",
    alt: "The Resolution row of EternalMonitor's Settings on Windows with its list open: 2420 × 1668 native, 1814 × 1250, 1614 × 1112, 1210 × 834, 970 × 668, 870 × 600, 1920 × 1080, 1920 × 1200 and 2048 × 1536. Below the Resolution row, beside the open list, are the Frame rate, Video quality limit and Stream PC audio rows. Demo data.",
    full: {
      image: img("EternalMonitor/SettingsResolution"),
      alt: "The Settings page of EternalMonitor's Windows app, Display section. How the iPad shows your PC is set to Second screen, Match the iPad's resolution is on, Orientation is Landscape, and the Resolution list is open with nine sizes, from 2420 × 1668 native down to 870 × 600, then 1920 × 1080, 1920 × 1200 and 2048 × 1536. Demo data.",
    },
  },
  {
    image: img("EternalMonitor/PerformanceInline"),
    title: "Encode time and encoder",
    caption: "The Performance page charts how long each frame takes to encode and names the GPU and encoder. Demo data from a sample NVIDIA session, not a measurement.",
    alt: "The Encode time chart of EternalMonitor's Performance page on Windows, average 1.1 ms and peak 3.5 ms, with a line near 1 ms and three spikes. Below it the Encoder card lists GPU NVIDIA GeForce RTX 4070, encoder H.264 NVENC, codec name h264_nvenc, resolution 1920 × 1080, capture display Extended display, target bitrate 15.0 Mbps and last frame size 32.8 KB. Demo data.",
    full: {
      image: img("EternalMonitor/Performance"),
      alt: "The Performance page of EternalMonitor's Windows app. Tiles show capture, encode and send at 60 fps and bandwidth at 14.8 Mbps, an Encode time chart shows a line near 1 ms with three spikes, and the Encoder card names an NVIDIA GeForce RTX 4070 using H.264 NVENC. Demo data.",
    },
  },
  {
    image: img("EternalMonitor/PairingQrInline"),
    title: "Pairing with a QR code",
    caption: "On the iPad, Scan QR code reads this code, which carries the PC's address and pairing key. Demo data: the address is a documentation address and connects to nothing.",
    alt: "The Scan to connect dialog of EternalMonitor's Windows app: a QR code, the address 192.0.2.10:9876, a note that the code carries this PC's pairing key and should only be shown to iPads you trust, and a Done button. Demo data.",
    full: {
      image: img("EternalMonitor/PairingQr"),
      alt: "The Scan to connect dialog over the Stream page of EternalMonitor's Windows app, with a QR code, the address 192.0.2.10:9876, a note about the pairing key and a Done button. Demo data.",
    },
  },
  {
    image: img("EternalMonitor/IpadConnectInline"),
    title: "Connecting from the iPad",
    caption: "The iPad app finds PCs on the same network, scans a PC's QR code or takes its address, and can connect over a USB cable. The PC in the list is a demo entry.",
    alt: "The EternalMonitor iPad app's connect screen: the app icon and name, Use this iPad as a second screen for your Windows PC, a Connect to your PC card with PC address and Port fields, Connect, Scan QR code and Find PCs, then Found on this network with EternalMonitor STUDIO-PC at 192.0.2.10, and a USB cable card. The found PC is a demo entry.",
    full: {
      image: img("EternalMonitor/IpadConnectFramed"),
      alt: "The EternalMonitor iPad app's whole connect screen in landscape, with the app's name, the Connect to your PC card, a found PC that is a demo entry, and the USB cable card.",
    },
  },
  {
    image: img("EternalMonitor/IpadSettingsPictureInline"),
    title: "Fit or fill the picture",
    caption: "In the iPad's settings, Picture chooses whether the PC's picture fits the screen or fills it, beside switches such as Show stream stats.",
    alt: "The EternalMonitor iPad app's Settings sheet, Streaming section, with Frame rate 60 fps and switches for Play PC audio, Show stream stats and Keep screen awake. The Picture menu is open with Fit checked and Fill below it. Under it the Connection section has three switches.",
    full: {
      image: img("EternalMonitor/IpadSettingsPictureFramed"),
      alt: "The EternalMonitor iPad app's Settings sheet over its connect screen, with the Picture menu open on Fit and Fill.",
    },
  },
  {
    image: img("EternalMonitor/IpadDrawingModeInline"),
    title: "Drawing mode for Apple Pencil",
    caption: "Drawing mode lets Apple Pencil draw in Windows apps with pressure and tilt, and ignores fingers on the picture.",
    alt: "The EternalMonitor iPad app's Settings sheet at Control and Apple Pencil. Control PC is on, the Command key acts as Ctrl, and Drawing mode is on, with a note that it draws with Apple Pencil in Windows apps with pressure and tilt. Connected PC says Not connected.",
    full: {
      image: img("EternalMonitor/IpadDrawingModeFramed"),
      alt: "The EternalMonitor iPad app's Settings sheet over its connect screen, scrolled to Control and Apple Pencil, with Drawing mode on.",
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
  title: "Approve a tag push",
  caption: "Pilot asks before it pushes the v2.14.0 tag, you allow it once, and its report arrives in the same task.",
  // On the poster, the loop's first frame, so it describes that frame alone.
  alt: "Pilot's release task shows a pending request to push v2.14.0 and an Allow once button, with Pilot's browser live in the Work pane beside it.",
};

const ctShots = [
  {
    image: img("Clawtrate/ComputerInline"),
    title: "Watch a bot's browser",
    caption: "The Work pane shows Pilot's browser live on the CI page for #487.",
    alt: "Pilot's Work pane on Computer: Pilot's name and avatar, the tabs Details, Files, Computer and Settings, the gateway's computer studio marked Not set up, and under Screen a live picture of Pilot's browser on Tidewell CI showing Changelog and release notes for 2.14.0, #487, 0206557 on main, All 4 checks passed, and its four checks, with buttons to enlarge it and stop watching, above the line Pilot's browser, used by all of its tasks, ci.tidewell.example.",
    full: {
      image: img("Clawtrate/Computer"),
      alt: "Pilot's task Cut 2.14.0, ending with Pilot's answer v2.14.0 is tagged and pushed, a table of three changes, a link to the release notes and the line Worked, 4 actions. The Work pane is on Computer. Above, the gateway's own computer, studio, reads Not set up. Below, under Screen and marked Live, a picture of Pilot's browser on Tidewell CI, its header saying how long ago the checks finished: Changelog and release notes for 2.14.0, #487, 0206557 on main, All 4 checks passed, and the four checks api / test, api / lint, api / build and docs / links. Buttons to enlarge the picture and to stop watching sit on its corner, and a line reads Pilot's browser, used by all of its tasks, ci.tidewell.example.",
    },
  },
  {
    image: img("Clawtrate/FixInline"),
    title: "See the fix as a diff",
    caption: "The Work pane shows the two lines Tinker changed in slots.js.",
    alt: "The Work pane showing slots.js, edited by Tinker, on Changes: Edited slots.js, plus 2 minus 2, and lines 7 to 18 of nextSlots, where the comment Each slot from the clinic's own wall clock replaces the line that calculated midnight, and the push line now builds each slot with zonedTime from the slot's minutes and the clinic's time zone.",
    full: {
      image: img("Clawtrate/Fix"),
      alt: "Tinker's task Red api tests on main. Tinker says all 22 api tests pass, that nextSlots added opening minutes to the instant of local midnight, and that on Sunday, November 1 Chicago had a 25-hour day, so every urgent-care slot came out an hour early: the first slot 08:00 before and 09:00 after, the last 15:30 and 16:30. It says it added a test that urgent care opens at 09:00 on March 14, 2027, when clocks go forward, and that the fix changes two lines. The Work pane shows slots.js on Changes, plus 2 minus 2: a comment replaces the line that calculated midnight, and the push line now builds each slot with zonedTime from the slot's minutes and the clinic's time zone.",
    },
  },
  {
    image: img("Clawtrate/HandoffInline"),
    title: "Hand work to another bot",
    caption: "Pilot started this task for Quill with a brief, and Quill answered with its release notes.",
    alt: "The top of the task Release notes for 2.14.0: Pilot started this task from Pilot's Cut 2.14.0, Pilot's brief asking for release notes for clinic developers that lead with the new reschedule endpoint, and the reply, docs/releases/2.14.0.md, 140 words, which summarizes two release-note items, the reschedule endpoint and that a Chicago urgent-care clinic showed its slots an hour early on November 1, with a test now checking its 09:00 opening on March 14, 2027, and says the internal changes were left out.",
    full: {
      image: img("Clawtrate/Handoff"),
      alt: "Quill's task Release notes for 2.14.0. Under its title a line says Pilot started this task from Pilot's Cut 2.14.0. Below is Pilot's brief, asking for release notes for clinic developers that lead with the reschedule endpoint, then Quill's reply: docs/releases/2.14.0.md, 140 words, which summarizes two release-note items, the reschedule endpoint and that a Chicago urgent-care clinic showed its slots an hour early on November 1, with a test now checking its 09:00 opening on March 14, 2027. The Work pane previews 2.14.0.md: Tidewell 2.14.0, Released December 5, 2026, Reschedule in one call, and under Fixed, Sunday slots on November 1, saying the same, and Webhook retries.",
    },
  },
  {
    image: img("Clawtrate/MessagedInline"),
    title: "Bots ask each other",
    caption: "Ward messaged Ledger about a slow endpoint, and the card shows the question and Ledger's reply.",
    alt: "An open card, Messaged Ledger, marked Replied: Ward sent, 11:55 AM, Did p95 on GET /v1/availability change this week, and Ledger replied, 11:55 AM, 412 to 655 ms week over week, that the weekly export can't place when it started, that #477's shorter clinic-hours cache is its first suspect, and that the hourly export would show whether the jump lines up with the deploy. Below it Ward's answer, ending I'd check the hourly export before changing the cache, and the line Worked, 1 action.",
    full: {
      image: img("Clawtrate/Messaged"),
      alt: "Ward's task Availability 5xx. Your message asks Ward to check with Ledger. An open card, Messaged Ledger, marked Replied, shows Ward's message asking whether p95 on GET /v1/availability changed this week, and under it Ledger's reply: 412 to 655 ms week over week, the weekly export can't place when it started, #477's shorter clinic-hours cache is its first suspect, and the hourly export would show whether the jump lines up with the deploy. Ward's answer follows, ending I'd check the hourly export before changing the cache.",
    },
  },
  {
    image: img("Clawtrate/ChartInline"),
    title: "Chart a table a bot made",
    caption: "The latency table opens as a chart of p95 for both weeks, by endpoint.",
    alt: "The file p95-w48-w49.csv in the Work pane, filtered to /v1/a, 4 of 8 rows, in Chart view as bars by endpoint, with the series p95_w48_ms and p95_w49_ms chosen and shown in the legend. GET /v1/availability has the highest week 49 bar, about 655, then POST /v1/appointments, about 300, DELETE /v1/appointments/{id} and GET /v1/appointments/{id}.",
    full: {
      image: img("Clawtrate/Chart"),
      alt: "Ledger's task Endpoints that got slower, with the file p95-w48-w49.csv open in the Work pane, filtered to 4 of 8 rows and shown as a bar chart of p95_w48_ms and p95_w49_ms side by side for GET /v1/availability, POST /v1/appointments, DELETE /v1/appointments/{id} and GET /v1/appointments/{id}. GET /v1/availability has the highest week 49 bar, about 655, and POST /v1/appointments the next, about 300. Beside the chart, Ledger's reply begins Two endpoints got more than 5% slower and lists GET /v1/availability, p95 412 to 655 ms, up 59%, and POST /v1/appointments, 238 to 301 ms, up 26%.",
    },
  },
  {
    image: img("Clawtrate/RoutinesInline"),
    title: "Routines on a schedule",
    caption: "Ward's morning digest runs every day at 9:00 AM Chicago time, and the one run shown was started by hand.",
    alt: "Part of a routine's page: it runs every day at 9:00 AM, Chicago; its instruction, to summarize Tidewell API errors from the last 24 hours against the day before; When to run with the schedule, the time zone Chicago and the next run today at 9:00 AM, 3:00 PM your time; and under Runs its one run, today 11:55 AM, started by hand, succeeded in 2.4 s with 10,746 tokens.",
    full: {
      image: img("Clawtrate/Routines"),
      alt: "The page of Ward's routine Morning error digest, with Run now, Pause and Edit. It runs every day at 9:00 AM, Chicago. Its instruction asks for a summary of the last 24 hours of Tidewell API errors against the day before. Under When to run: Schedule, every day at 9:00 AM; Time zone, Chicago; Next run, today, Saturday December 5 at 9:00 AM, 3:00 PM your time; it runs in a new conversation each time and its results are announced to the gateway's channels. Under Runs, one run: today 11:55 AM, started by hand, succeeded in 2.4 s with 10,746 tokens.",
    },
  },
  {
    image: img("Clawtrate/BudgetInline"),
    title: "Token use against a budget",
    caption: "Usage shows Ledger at 93% of its weekly token budget.",
    alt: "Ledger's Usage page in the Work pane: Budget, a bar at 232,959 of 250,000 tokens this week, 93%, the warning Ledger has used 93% of its weekly budget and a Raise budget button, then Usage for this week with input, output, cache read, cache write, the total of 232,959 tokens and a cost of about $0.72.",
    full: {
      image: img("Clawtrate/Budget"),
      alt: "Ledger's task Compute cost per clinic, November: your question asks which five clinics cost the most in compute in November, and Ledger's answer gives $4,212 across 61 clinics with a table of the five highest. A line under it reads Ledger has used 93% of its weekly budget: 232,959 of 250,000 tokens. Beside it the Work pane is on Settings, Usage, from the top: Budget, a bar at 232,959 of 250,000 tokens this week, 93%; the warning Ledger has used 93% of its weekly budget and a Raise budget button; this week's input, output, cache read and cache write tokens, the total of 232,959 tokens and a cost of about $0.72.",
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
      "What it is: an independent studio that started in Boston in 2025 as two people under the name Eternal Reverse, and became Sideband in September 2026. There are five of us now, working from Boston and Winnipeg. The studio's site lists 16 projects, 14 of our own and 2 apps for local businesses. They span systems engineering (Rust + Swift display streaming), native iOS (SwiftUI + HealthKit), video (a DaVinci Resolve plugin), GPU computing and the web. EternalMonitor, Upflow2x, EternalExchange, TandemCode, Eternal Summary, hushtype and the Signature Cuts 413 site are live. Clawtrate and EternalRichPresence are in beta, and Exerly Fitness is still in development.\n\n" +
      "What I do here: co-founder and lead engineer. I work on Clawtrate, and wrote the Rust host + Swift client behind EternalMonitor (DXGI capture, hardware H.264, Metal render), the SwiftUI iOS app + Node API behind Exerly Fitness, and most of the studio site itself, which is Next.js 14 with a page for each project and each of us.",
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
    tagline: "Windows → iPad over Wi-Fi or USB · eternalmonitor.dev",
    why:
      "I refused to pay $40 for an iPad-as-second-display app that lagged. So I wrote my own.",
    accent: LIVE,
    status: "live",
    sideband: true,
    logo: emLogo,
    stars: starsOf(monitor.repo) ?? monitor.stars,
    badge: monitor.latest.tag,
    pitch: "Turns an iPad into a second display for Windows, over Wi-Fi or USB.",
    description:
      "A Rust host and a native Swift iPad app that turn an iPad into a second display for Windows. Extend or mirror, over Wi-Fi or USB, with touch, Apple Pencil and PC audio.",
    // The facts were checked against v0.3.6. The sections are the same words
    // as the paragraphs they replaced, with the inline labels made titles and
    // the defended details made a list.
    sections: [
      {
        title: "The problem",
        body: "Wireless second-monitor apps either cost a subscription, need a dongle, or buckle the moment the network gets busy.",
      },
      {
        title: "How it works",
        body: "A Rust host captures the Windows desktop through DXGI and encodes it through FFmpeg on NVIDIA NVENC, AMD AMF or Intel Quick Sync, chosen by the graphics cards it finds, with libx264 as the software fallback. H.264 by default, HEVC if you ask for it. Each frame goes out as numbered UDP fragments to a SwiftUI iPad app that decodes on VideoToolbox and draws through Metal. Over USB the same messages go through the tunnel Apple's device service provides. UDP over TCP was deliberate. A late packet should not hold up everything behind it.",
      },
      {
        title: "Design details I'd defend",
        list: [
          "H.264 Baseline specifically, because that's what the iPad's hardware decoder is happiest with.",
          "Fragment counters widened u8 → u16 once frames started exceeding 255 fragments.",
          "On Wi-Fi the iPad asks again for a missing fragment as soon as a later one shows the gap, and gives the repair an 8 to 25 ms window, which pauses for up to 100 ms while traffic stalls.",
          "A keyframe is held and repaired for up to about a second instead of being dropped at that deadline, because on Wi-Fi losing 4 to 22% of its packets each replacement arrived incomplete too.",
          "The bitrate follows the iPad's own reports between 4 and 50 Mbps.",
          "Discovery is mDNS, with manual IP and a QR code as the reliable paths.",
        ],
      },
      {
        title: "Honest status",
        body: "The Windows installer is on GitHub Releases and the iPad app is on TestFlight, not the App Store yet. The installer is not code-signed yet either, so Windows SmartScreen asks before it runs. Mirroring works on Windows 10, version 1809 or later, and on Windows 11. Extending is built for Windows 11 and only works on some Windows 10 PCs. Every tap, keystroke and Pencil stroke goes back to the PC. I have not instrumented true glass-to-glass latency, so I don't quote a number for it. MIT, and the repository lives under Sideband now.",
      },
    ],
    // "Break the Wi-Fi" (src/front/WifiFigure.jsx), after the reading: the
    // receiver from 0.3.4 and from 0.3.6, live on the same bad network.
    breakTheWifi: true,
    tech: ["Rust", "SwiftUI", "DXGI", "FFmpeg", "H.264 / HEVC", "VideoToolbox", "Metal", "Opus", "tokio", "mDNS"],
    features: [
      "Extend the desktop onto the iPad, landscape or portrait, or mirror any screen",
      "Wi-Fi or USB, and plugging in a cable takes over a Wi-Fi session",
      "Apple Pencil as a Windows Ink pen, with pressure and tilt",
      "Touch, keyboard, trackpad and mouse input back to the PC",
      "NVENC / AMF / QSV encode with a libx264 fallback",
      "Fragment repair on Wi-Fi, bitrate between 4 and 50 Mbps",
      "PC audio to the iPad as Opus",
      "mDNS discovery, with manual IP and QR pairing",
      "A resolution choice for each iPad's second screen",
      "The iPad connects by itself when a paired PC that didn't answer shows up again",
    ],
    github: monitor.url,
    live: "https://eternalmonitor.dev",
    releaseNotes: releaseNotesOf("sidebandstudio/EternalMonitor"),
    film: emFilm,
    shots: emShots,
    // The Work deck gets each screen's whole picture, not the page's crop,
    // and shows each one's label under it. A label says what its picture
    // shows, and that its numbers are demo data wherever there are any: the
    // Performance capture itself says "Live measurements".
    images: [kaEternalMonitor, ...emShots.map((s) => s.full.image)],
    imageLabels: [
      "Frame Transport",
      "The iPad as a second screen, demo data",
      "Resolution of the second screen, sizes from a demo iPad Pro",
      "Encode time and encoder, demo data, not a live measurement",
      "Pairing with a QR code, demo address",
      "Connecting from the iPad, a demo PC in the list",
      "Fit or fill the picture",
      "Drawing mode for Apple Pencil",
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
  // Every statement here comes from sidebandstudio/clawtrate (README,
  // docs/architecture.md, docs/decisions.md, its releases and contributors)
  // or clawtrate.dev, as of 2026-12-04. The reviewer's list of each claim
  // and its source was kept with this change.
  {
    slug: "clawtrate",
    title: "Clawtrate",
    tagline: "desktop app for OpenClaw · clawtrate.dev",
    accent: BUILDING,
    status: "beta",
    sideband: true,
    logo: ctLogo,
    stars: starsOf("sidebandstudio/clawtrate"),
    badge: "Beta",
    pitch: "A free, open-source desktop app for working with your OpenClaw bots.",
    description:
      "A free, open-source desktop app for OpenClaw. It sets up a gateway on your Mac or connects to one you run, and shows each bot's tasks, conversation and work in one window. In beta on macOS, with frequent builds.",
    sections: [
      {
        title: "What it is",
        body:
          "OpenClaw runs AI agents on a gateway you host, with their models, tools and memory. Clawtrate is a desktop app for them, and it calls them bots. It sets up a local OpenClaw gateway on your Mac, or connects to one you already run. Your bots live in a sidebar with their tasks under each one, the conversation sits in the middle, and the Work pane beside it shows the task's files.\n\n" +
          "A run's actions fold into one line at the end of the run. Open it and each action is a card in plain words: read notes.md, edited house-log.md, searched the web. Approvals, questions and messages to other bots stay in view.",
      },
      {
        title: "How it works",
        body:
          "OpenClaw runs the bots, and Clawtrate is only the client. One host process holds the gateway connection and the device key. On the desktop that host is Electron's main process, and for a browser it is a small web host. The interface never talks to the gateway. It draws the state the host sends and sends commands back.\n\n" +
          "It joins the gateway as a paired device that starts read-only, asks once for more the first time you send or answer something, and never asks for admin. Where the gateway lacks something a feature needs, the project adds an OpenClaw plugin, and the Mac beta installs none onto your gateway when you connect.",
      },
      {
        title: "Honest status",
        body:
          "Clawtrate is in beta, on macOS 13 or later for Apple silicon and Intel. Its built-in OpenClaw setup downloads Node.js and OpenClaw builds that do not support macOS 13.0 to 13.4, so on those you install OpenClaw separately and connect to it. Every build is signed with a Developer ID and notarized by Apple. Beta builds come out often, at least one a day from November 22 to December 4, and Settings → Updates installs them. Windows builds are not published yet, and the iPhone app is still in development with no public release. Connecting over SSH, per-bot tool permissions and voice are on the roadmap, not in the beta.\n\n" +
          "You bring your own model provider account, and its credentials stay on the gateway. It is MIT, built in the open, and not affiliated with OpenClaw. I have written nearly nine in ten of its commits.",
      },
    ],
    tech: ["TypeScript", "React 19", "Electron", "electron-vite", "OpenClaw gateway client", "Expo", "Vitest", "Playwright"],
    features: [
      "Sets up OpenClaw on your Mac, or connects to a gateway on this computer or another",
      "Bots with their own name, job, avatar, model and reasoning effort",
      "Tasks under each bot, and a running turn you can steer or stop",
      "Plain-words action cards, with commands and thinking shown on request",
      "Approvals and bot questions answered in the chat",
      "Routines in list and calendar views, with run history",
      "Usage by bot, with daily or weekly token warning budgets",
      "Search across bots, tasks, messages, files and settings with ⌘ K",
      "Read-only following, or full control with the exact grants shown",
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

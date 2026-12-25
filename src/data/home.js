// src/data/home.js: the homepage's words and its work history.
//
// experience.js is the long form, one entry per role with a case study behind
// each, and it is read by the playground. This is the short form for the
// homepage: one entry per stint, so Philips is here twice (the co-op, then
// back part-time) where experience.js has one entry, and the Amazon role that
// has not started yet is here and not there. Dates follow the résumé (the degree
// is "Expected May 2027" there). A role that changes is changed in both.
//
// Its own file rather than read out of experience.js, because that file is
// mostly case-study prose and the homepage would download all of it to show
// a few lines.
import awsLogo from "../assets/PreviousExperience/awslogosvg.norm.png";
import philipsLogo from "../assets/PreviousExperience/PhilipsLogo.norm.png";
import topChoiceLogo from "../assets/PreviousExperience/Topchoicerealtylogo.norm.png";
import neuLogo from "../assets/PreviousExperience/NEULOGO.norm.png";
// The wordmark's square mark on its own: the full lockup is three times wider
// than it is tall, and at this size it was an unreadable line.
import pinnatecMark from "../assets/front/logos/pinnatec-mark.png";

// Ali's own words, from his GitHub profile README, without the emoji.
export const intro = {
  lede:
    "Hi! I’m Ali, or you can call me Aldo. I’m a fourth year studying computer science and political science at Northeastern University in Boston.",
  line:
    "At 12, I scripted Roblox games and cashed out my Robux to buy PC parts. These days I build AI tools, turn iPads into monitors and write software for the suspension on my S6.",
};

// The line under his name. Under it, Boston and Seattle with their local
// times (src/front/clock.js). profile.base stays what the rest of the site
// reads for where he is based.
// In two halves, which a narrow screen wraps between and never inside.
export const headline = ["Software Engineer,", "applied AI and systems"];

// The work history, newest first, one entry a stint: AWS and Philips are
// here twice because he went back to both. `sign` is the name as the homepage
// paints it on the road and `year` the date where there is no room for `when`.
// `logo` stands on a dark plate, or a light one (`plate`) where it is dark.
// `slug` is the role's page (src/data/work.js), `figure` the one number to
// remember it by, each of them on that page too, `links` what is out in the
// world to see, and `more` another role's page worth going to from this one.
export const timeline = [
  {
    org: "Amazon Web Services",
    sign: "AWS",
    logo: awsLogo,
    when: "Starts Jul 2027",
    year: "2027",
    role: "Software Development Engineer, ADC",
    note: "I interned here in summer 2026. Next July I’m back, full time.",
    more: { label: "The internship", slug: "aws-cloudformation" },
    figure: { value: "2×", label: "at AWS: intern, then engineer" },
  },
  {
    org: "Pinnatec Auto",
    sign: "Pinnatec",
    logo: pinnatecMark,
    slug: "pinnatec-auto",
    when: "Sep 2026 to now",
    year: "Now",
    role: "Lead Full Stack Engineer, part-time",
    note: "Virtual Link, the module that lowers my S6: an Expo app, a WordPress backend and ESP32 firmware.",
    figure: { value: "41", label: "pull requests merged" },
  },
  {
    org: "Philips",
    sign: "Philips",
    logo: philipsLogo,
    plate: "bone",
    slug: "philips-zero-touch",
    when: "Aug 2026 to now",
    year: "Now",
    role: "SDE Co-op, back part-time",
    note: "Back with the same team, part-time while I finish my degree.",
    figure: { value: "2×", label: "at Philips: co-op, then part-time" },
  },
  {
    org: "Amazon Web Services",
    sign: "AWS",
    logo: awsLogo,
    slug: "aws-cloudformation",
    when: "Jun to Sep 2026",
    year: "2026",
    role: "SDE Intern, AWS CloudFormation",
    note: "Policy-based resource sharing: register a private type once and one policy shares it with the whole organization. AWS launched it in Dec 2026.",
    links: [
      { label: "AWS launch post", href: "https://aws.amazon.com/about-aws/whats-new/2026/11/cloudformation-registry-org-sharing/" },
      { label: "User guide", href: "https://docs.aws.amazon.com/AWSCloudFormation/latest/UserGuide/registry-org-shared.html" },
    ],
    figure: { value: "8,000+", label: "accounts had each registered their own copy of one type" },
  },
  {
    org: "Philips",
    sign: "Philips",
    logo: philipsLogo,
    plate: "bone",
    slug: "philips-zero-touch",
    when: "Jan to Jun 2026",
    year: "2026",
    role: "SDE Co-op, System Integration",
    note: "Zero-touch Windows deployment with Secure Boot on. I pitched it, designed it and shipped it.",
    figure: { value: "~1,000", label: "machines a refresh, and nobody walks up to one with a USB stick" },
  },
  {
    org: "Top Choice Realty",
    sign: "Top Choice",
    logo: topChoiceLogo,
    slug: "top-choice-realty",
    when: "Apr to Aug 2024",
    year: "2024",
    role: "Frontend Developer Intern",
    note: "A client management app for twenty agents who had to ask someone else for every record.",
    figure: { value: "45 s", label: "to look up a client, down from 5+ minutes" },
  },
  {
    org: "Northeastern University",
    sign: "Northeastern",
    logo: neuLogo,
    plate: "bone",
    slug: "northeastern",
    when: "2023 to May 2027",
    year: "2023",
    role: "B.S. Computer Science and Political Science",
    note: "In Boston. The CS half is systems, algorithms and software design.",
    figure: { value: "4th", label: "year, and I’m done in May 2027" },
  },
];

// The homepage's three products, a line each.
export const built = [
  { slug: "clawtrate", line: "A Mac app for running your own team of bots." },
  { slug: "eternal-monitor", line: "Makes an iPad or iPhone a second screen for Windows or Mac." },
  { slug: "sideband", line: "The software studio I co-founded in Boston. Five of us ship our own products under its name." },
];

// The rest, each in a line shorter than its page's, and which of its pictures
// (`images` in projects.js) shows it best.
export const also = {
  "exerly-fitness": { line: "Fitness tracking with an AI coach, on the web, with a native iPhone app on the way.", picture: 1 },
  "eternal-exchange": { line: "A Minecraft mod that works out what every item in the game is worth as the world loads.", picture: 1 },
  "moops-bookstore": { line: "Shelves, reviews and clubs for keeping track of what you read.", picture: 1 },
  "eternal-rich-presence": { line: "Shows your Apple Music or Spotify song on Discord.", picture: 2 },
  "face-analytics": { line: "Guesses your age and mood from the camera. No frame leaves your device.", picture: 1 },
  "signature-cuts": { line: "The site of a barbershop in Chicopee, with booking over WhatsApp.", picture: 1 },
};

// The question box and prompts under the intro.
export const ask = {
  placeholder: "Ask about my work, cars or projects",
  suggestions: ["What is Eternal Monitor?", "What did Ali do at AWS?", "What’s under the hood of the S4?"],
};

export const playgroundCard = {
  label: "The playground",
  title: "I took my S4 to Night City.",
  body: "A fan-made Night City, drawn like Cyberpunk: Edgerunners, running in your browser. Drive it, walk it, or play it through as David in ten chapters.",
  cta: "Enter the playground",
};

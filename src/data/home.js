// src/data/home.js: the homepage's words and its work history.
//
// experience.js is the long form, one entry per role with a case study behind
// each, and it is read by the playground. This is the short form for the
// homepage: one row per stint, so Philips is two rows (the co-op, then back
// part-time) where experience.js has one entry, and the Amazon role that has
// not started yet is here and not there. Dates follow the résumé (the degree
// is "Expected May 2027" there). A role that changes is changed in both.
//
// Its own file rather than read out of experience.js, because that file is
// mostly case-study prose and the homepage would download all of it to show
// a few lines.
import awsLogo from "../assets/PreviousExperience/awslogosvg.norm.png";
import philipsLogo from "../assets/PreviousExperience/PhilipsLogo.norm.png";
import pawtograderLogo from "../assets/PreviousExperience/Pawtograder.norm.png";
import topChoiceLogo from "../assets/PreviousExperience/Topchoicerealtylogo.norm.png";
import neuLogo from "../assets/PreviousExperience/NEULOGO.norm.png";
import defalcoLogo from "../assets/PreviousExperience/RobertDefalcoRealty.norm.png";
// The wordmark's square mark on its own: the full lockup is three times wider
// than it is tall, and at the size of a row it was an unreadable line.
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

// The timeline, one entry a company, newest first, laid out the way
// hadisalman.com's journey is: the dates, the company, a line on what it is,
// then each role there with its own dates when there was more than one.
// `current` marks the ones still going, and the one not started yet. `slug`
// is the entry's page (src/data/work.js), on the company or, where one
// company had roles with and without one, on the role.
export const timeline = [
  {
    org: "Amazon",
    logo: awsLogo,
    when: "Summer 2026, and from Jul 2027",
    current: true,
    roles: [
      { title: "Software Development Engineer, ADC", when: "Starts Jul 2027", incoming: true },
      { title: "SDE Intern, AWS CloudFormation", slug: "aws-cloudformation", when: "Jun to Sep 2026", note: "Org-wide sharing of private resource types on the CloudFormation Registry. AWS launched it in Dec 2026." },
    ],
  },
  {
    org: "Pinnatec Auto",
    slug: "pinnatec-auto",
    logo: pinnatecMark,
    when: "Sep 2026 to now",
    current: true,
    role: "Lead Full Stack Engineer, part-time",
    note: "Virtual Link: an Expo app, a WordPress backend and ESP32 firmware.",
  },
  {
    org: "Pawtograder",
    slug: "pawtograder",
    logo: pawtograderLogo,
    when: "Aug 2026 to now",
    current: true,
    role: "Backend Engineer",
    note: "Northeastern's open-source autograder.",
  },
  {
    org: "Philips",
    slug: "philips-zero-touch",
    logo: philipsLogo,
    when: "Jan 2026 to now",
    current: true,
    note: "Zero-touch Windows deployment for a ~1,000-machine fleet, Secure Boot on.",
    roles: [
      { title: "SDE Co-op, back part-time", when: "Aug 2026 to now" },
      { title: "SDE Co-op, System Integration", when: "Jan to Jun 2026" },
    ],
  },
  {
    org: "Top Choice Realty",
    slug: "top-choice-realty",
    logo: topChoiceLogo,
    when: "Apr to Aug 2024",
    role: "Frontend Developer Intern",
    note: "A client management app that took a lookup from 5+ minutes to 45 seconds.",
  },
  {
    org: "Northeastern University",
    slug: "northeastern",
    logo: neuLogo,
    when: "2023 to May 2027",
    current: true,
    role: "B.S. Computer Science and Political Science",
  },
  {
    org: "Robert DeFalco Realty",
    slug: "robert-defalco-realty",
    logo: defalcoLogo,
    when: "Jun to Sep 2023",
    role: "Computer Technician Intern",
    note: "On-site IT across three offices.",
  },
];

// The homepage's three products, a line each.
export const built = [
  { slug: "clawtrate", line: "A desktop app for your OpenClaw bots, in beta on the Mac." },
  { slug: "eternal-monitor", line: "Turns an iPad into a second display for Windows." },
  { slug: "sideband", line: "The software studio I co-founded in Boston. Five of us ship our own products under its name." },
];

// The question box and prompts under the intro.
export const ask = {
  placeholder: "Ask about my work, cars or projects",
  suggestions: ["What is Eternal Monitor?", "What did Ali do at AWS?", "What’s under the hood of the S4?"],
};

export const playgroundCard = {
  label: "The playground",
  title: "I took my S4 to Night City.",
  body: "A Cyberpunk: Edgerunners fan film that opens into my interactive portfolio.",
  cta: "Enter the playground",
};

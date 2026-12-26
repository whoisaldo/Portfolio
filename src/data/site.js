// src/data/site.js: page structure.
//
// This list used to exist three times, in three slightly different shapes:
// Navbar.jsx (as `[01]`-style numbered links), SideRail.jsx (as Roman numerals
// I-VI) and HUDOverlay.jsx (as SCREAMING_SNAKE codenames). Three numbering
// systems on screen at once, none of which agreed. One list now.
//
// Labels stay plain English through the cyberpunk pass. The theme is carried
// by the chrome around them (chamfers, hazard tape, the decode on entry) and
// not by renaming Experience to SERVICE RECORD. A recruiter should never have
// to translate a nav item before they can use it.
//
// `nav: false` means "in the right-edge index rail, not in the top bar".
// Stack sits immediately below About, so scrolling to About lands on both and
// the top bar stays at five items rather than six.
//
// The console is not in this list on purpose. It used to be section five; it
// is an easter egg now (backtick, or /console). See src/components/Console.jsx.
export const sections = [
  { id: "hero", label: "Top", nav: false },
  { id: "projects", label: "Work", nav: true },
  { id: "experience", label: "Experience", nav: true },
  { id: "about", label: "About", nav: true },
  { id: "stack", label: "Stack", nav: false },
  { id: "garage", label: "Garage", nav: true },
  { id: "contact", label: "Contact", nav: true },
];

export const navSections = sections.filter((s) => s.nav);

// The hashes that were a section of the page at "/" while that was the
// playground, which old links still name (Root.jsx). "teardown" is the
// garage's old name; Home.jsx still honours it.
export const oldHashes = [...sections.map((s) => s.id), "teardown"];

// Where the scrolling page lives. It was "/" until the plain homepage took
// that address (src/front/); every link that means "the cinematic's own home"
// goes through this, so moving it again is one line.
export const PLAYGROUND = "/playground";

// Straight into the car: the braindance's free roam with no title and no
// recording first (src/braindance/Braindance.jsx). Desktop only.
export const DRIVE = { label: "Drive the S4", to: "/braindance?drive" };

// The game's own front door: the play menu, with the city loading behind it
// (src/braindance/hud/Menu.jsx).
export const PLAY = { label: "Play", to: "/braindance?play" };

// GitHub Pages answers /playground with a redirect to /playground/, so a
// reader who arrives from outside lands on the trailing-slash form.
export const atPlayground = (pathname) => pathname.replace(/\/+$/, "") === PLAYGROUND;

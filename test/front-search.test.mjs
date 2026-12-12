import test from "node:test";
import assert from "node:assert/strict";
import { passages } from "../src/front/search.js";

const pages = [
  { url: "/blog/night-city/", title: "Drive the cars in Night City", text: "Under the hood\nHow I built an RS4 bumper" },
  { url: "/", title: "Ali Younes", text: "Intro\n\nGarage\nMy two cars\n\nS4 B8.5\nSupercharged V6\n\nS6 C7\nTwin turbo V8" },
  { url: "/work/aws-cloudformation/", title: "Amazon Web Services", text: "CloudFormation\nResource sharing" },
  { url: "/work/eternal-rich-presence/", title: "Eternal Rich Presence", text: "Discord" },
];
test("the preview finds the build before the article and keeps the neighbouring engine notes", () => {
  const [s4] = passages(pages, "What’s under the hood of the S4?");
  assert.equal(s4.url, "/");
  assert.match(s4.context, /Supercharged V6/);
  assert.equal(passages(pages, "Which cars does Ali drive?")[0].url, "/");
  assert.equal(passages(pages, "S4").length, 1);
});
test("the preview resolves portfolio abbreviations and has an honest no-match result", () => {
  assert.equal(passages(pages, "What did Ali do at AWS?")[0].url, "/work/aws-cloudformation/");
  assert.equal(passages(pages, "What is ERP?")[0].url, "/work/eternal-rich-presence/");
  assert.equal(passages(pages, "unrelated")[0].rank, 0);
});

---
title: AI Can Write the Fix. You Still Have to Own It.
date: 2026-11-22
summary: Open-source projects are flooding with AI-generated code nobody bothered to verify. Banning the tool misses the real problem: holding the human behind the keyboard accountable.
layout: magazine
rubric: Opinion
section: AI & Software Infrastructure
lead: /blog/ai-can-write-the-fix/outlook-loading.mp4
leadPoster: /blog/ai-can-write-the-fix/outlook-loading.jpg
leadAlt: Microsoft Outlook’s loading screen, its envelope logo animating on an otherwise blank white page
standalone: true
unlisted: true
---

On November 12, people all around the world opened Microsoft Outlook and saw infinite loading and then nothing. Their email stopped loading, and parts of Teams stopped working too. According to [Microsoft’s final incident report](https://tianyin.github.io/misc/pir_microsoft_365_11-12-2026.pdf), the problem was traced back to a routine update that started rolling out in July. Tests on older hardware missed a bug that showed up when newer servers were under heavy load. The bug sat quietly for months. Then it helped knock out access to Microsoft 365 services for [tens of millions](https://www.cnn.com/2026/11/12/business/live-news/microsoft-global-outage-intl-hnk?post-id=cmwf7seeu0000356tpzkz5q54) of people that lasted over a day.

Picture spending your Sunday night maintaining a free software library that thousands of websites rely on, and hundreds of millions of real people rely on. Ten strangers drop proposed fixes into your inbox, like normal as it’s been for years. The code looks clean, and the notes sound confident. You ask one contributor why they rewrote a sensitive line, and they vanish or paste another generic reply straight from a chatbot filled with em dash AI-slop. They haven’t tested what happens under unusual conditions, and they can’t explain what the AI wrote. Suddenly, checking whether that “free” fix will break someone’s app four months later becomes your unpaid problem.

Your web browser, the checkout pages where you pay your bills, and the servers behind banks and hospitals all rely on open-source software. Anyone can propose a fix, but the people who look after the project, its maintainers, must decide whether it’s safe to accept. AI can draft a neat-looking fix in a matter of seconds. That doesn’t make it any faster for a maintainer to work out what it might break.

## Two very different answers to the same flood

Open-source communities have split over how to respond. In July 2026, members of [Codeberg](https://blog.codeberg.org/protecting-our-floss-commons-from-llms.html), a nonprofit that hosts open-source code, voted to restrict heavily AI-generated “vibe-coded” projects. [Andrej Karpathy](https://x.com/karpathy/status/1886192184808149383) coined the term for a way of working where you can “forget that the code even exists.” That might be fine for a weekend project. It’s a different story when someone else has to figure out what the code does and keep it running. [Apache Iceberg](https://iceberg.apache.org/contribute/#guidelines-for-ai-assisted-contributions) took a different approach: “Use AI for acceleration, then verify.” If you use AI, say so. Run the tests, explain your choices, and be honest about what you’re still unsure about. Andrej is a massive influence in the AI community currently, and has worked at frontier labs like Anthropic, OpenAI, Tesla, and Google DeepMind.

As a computer science student who has built production software during internships at Philips and AWS, I use AI coding tools every day for development, and I stand behind Iceberg’s approach. Rejecting useful software because AI helped draft it defeats the point of open source, which exists so people can build useful tools and iterate quicker but at a high bar, learn from them, and improve them together.

At AWS, I built an AI code-review bot to help catch issues before code reached production. I watched engineers push back even when one of its comments flagged a real bug. Pushing back on a wrong suggestion makes sense. Dismissing a helpful catch because of the tool that spotted it doesn’t make the software any safer.

On my own time, AI helped me build Eternal Monitor, an app that grew to over 5,000 users. It lets people use an iPad as a second monitor or draw on it. I wouldn’t have been able to maintain an app that is complex on my own without leveraging the latest AI tools. On the flip side: I also wouldn’t want to be the person spending Sunday night figuring out whether someone else’s AI-generated fix works and reading through their AI slop.

<figure class="mag-figure">
<p class="mag-figure-title">Figure 1. Who checks AI-drafted code?</p>
<div class="mag-flow chamfer">
<div class="mag-flow-step"><p class="mag-flow-card chamfer chamfer-sm">AI drafts a fix</p></div>
<div class="mag-flow-step mag-flow-ask"><p class="mag-flow-card chamfer chamfer-sm">Does the contributor test it and own it?</p></div>
<div class="mag-flow-ends">
<div class="mag-flow-end mag-flow-no"><span class="mag-flow-tag">No</span><p class="mag-flow-card chamfer chamfer-sm">The maintainer is left with the testing and guesswork.</p></div>
<div class="mag-flow-end mag-flow-yes"><span class="mag-flow-tag">Yes</span><p class="mag-flow-card chamfer chamfer-sm">The contributor tests it and explains their choices. The maintainer has something to review.</p></div>
</div>
</div>
</figure>

## Why asking “Did AI write this?” misses the point

Back to your Sunday night. Would a label saying “AI wrote this” tell you whether it’s safe to accept? In [one experiment with 385 reviewers](https://search.usi.ch/en/publications/70485), an AI label didn’t make a clear difference in what people approved. Complicated code did. Reviewers were more likely to let a bad change through when the code was harder to follow.

And sometimes there isn’t much of a review to begin with. In [a study of open-source projects](https://arxiv.org/html/2601.13754v1), about 80 percent of the accepted AI-assisted changes had no outside review or comment recorded. That doesn’t mean nobody tested them. It does mean “accepted” and “checked” aren’t the same thing.

Think about a bridge. An architect can use software to draft the blueprint faster than drawing it by hand. If the bridge collapses, nobody’s first question is how long it took to draw. We’re going to ask whether the engineer checked the calculations before signing off, which is the entire point of verification when users at scale depend on it and maintainers can’t keep up.

## A saner standard: Judge ownership, not origin

Software deserves the same standard. Instead of arguing over whether AI is good or bad for open source, instead we should be asking three questions about any proposed fix. Can you explain what you changed and why? Can you show me a test that fails before the fix and passes afterward, and tell me what you haven’t checked? If something does end up breaking, later, will you answer my questions and help fix it? Although, I recognize the last one is a bit difficult to enforce upon a contributor.

Even a thoroughly tested contribution takes real time to review. Volunteer maintainers can only take on so much. It’s reasonable to set a fix aside because nobody has time to review it. That’s different from turning down useful, verified code just because an AI assistant may have assisted in writing it.

You don’t need to read a single line of code to care about any of this. Microsoft says AI didn’t cause the Outlook outage. A bug from July got past testing and stayed hidden until people opened their email in November and couldn’t get in. AI can write a fix in minutes. What it can’t do is wake up at 3 a.m. and answer for a broken update. Stop asking whether AI helped write the software you rely on. Start asking whether a human checked it and is willing to own it. The future of AI assisted development will always revolve around humans being in the loop.

---

completed for a class at NEU :)

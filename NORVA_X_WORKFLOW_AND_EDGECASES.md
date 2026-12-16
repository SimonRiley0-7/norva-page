# NORVA — X (Twitter) Growth Workflow, Examples & Real-Life Edge Cases

> **Core Rule:** *Relevance first, persuasion second.* Never turn every conversation into a sales pitch. Skip irrelevant opportunities, ground every claim in verified product facts, and stop immediately when someone declines.

---

## 1. Complete 10-Step X Workflow

1. **Connect X & Understand the Startup:** Authorize X access; capture website, product description, verified features, pricing, limitations, competitors, ideal customer profile (ICP), and the founder's Writing Style DNA.
2. **Set Campaign Goal & Audience:** Choose goal (`Waitlist Signups`, `App Downloads`, `Paying Customers`, `Feedback`, or `Awareness`), target audience, duration (`3d`, `7d`, `14d`, `30d`, or custom dates), and topics.
3. **Discover Relevant Posts & People:** Search for direct tool requests, problem complaints, competitor dissatisfaction, and high-signal discussions using keywords + semantic meaning (never treat every founder as a lead).
4. **Rank Opportunities & Choose Action:** Score by problem relevance, ICP fit, intent, recency, context, and openness to contact; drop duplicates and declined leads.
5. **Draft Public Replies or Appropriate DMs:** Match reply type to intent (direct demand vs. pain advice vs. non-promo discussion) in the founder's own writing style.
6. **Review & Publish Safely:** Show original post, match reason, and draft for founder approval/assisted open (or authorized auto-reply where permitted).
7. **Manage Incoming Replies & Private Conversations:** Classify every response in the Smart Inbox and answer using verified facts—escalating unknowns to the founder.
8. **Create & Schedule Original Posts in Parallel:** Turn recurring audience questions into educational posts, build-in-public updates, and product demos.
9. **Track Visits, Signups & Customers:** Measure the full funnel via `/r/<tracking_ref>` links and conversion webhooks (Waitlist Signups & `.dmg`/`.exe` Downloads).
10. **Learn & Improve:** Identify which topics, queries, and reply styles convert best, and refine style via edits and *"Don't reply like this, reply like this"* rules.

---

## 2. Intent Ranking & Reply Examples

### Intent Tiers (Norva & InvoiceFlow Examples)
| Tier | Norva Example | InvoiceFlow Example | Action |
| :--- | :--- | :--- | :--- |
| **Very High Intent** | *"Anyone know a tool to find SaaS customers?"* | *"Any tool to track unpaid invoices?"* | Transparent product reply + soft offer |
| **High Relevance (Pain)** | *"Getting my first 100 users is difficult."* | *"I keep forgetting to chase late payments."* | Help-first tip; mention product only if natural |
| **General Discussion** | *"What is your growth strategy?"* | *"How do you manage freelance admin?"* | Helpful contribution with **zero promotion** |
| **Low Relevance** | *"Just launched my startup!"* | *"Finished a logo design today!"* | **Skip** |

### Public Reply Examples
- **Direct Demand:** *"We are building NORVA for this. It helps founders discover conversations where people are discussing the problem their product solves. We are accepting waitlist signups at meetnorva.com."*
- **Helpful (No Pitch):** *"Try searching for people complaining about the problem your product solves, rather than searching for customers by job title."*
- **Parallel Original Post:** *"Finding customers is not always about sending more DMs. Sometimes it is about finding the conversations that are already happening."*

---

## 3. Direct Messages & Smart Inbox

### When to Start a DM
1. Someone expresses public interest and welcomes a DM.
2. Someone messages the founder first.
3. Norva spots a high-fit prospect and drafts a **transparent** cold DM for manual review (*disclose commercial purpose early; never automatically send unsolicited DMs*).

### Example DM Flow
- **Founder:** *"Hey, saw your post about customer acquisition. We are building something around this problem. Is finding customers or converting them the bigger challenge?"*
- **Prospect:** *"Finding them. I spend hours on X and Reddit."*
- **Founder:** *"That is the problem we are tackling with NORVA. It helps find relevant conversations. Would you be interested in checking it out?"*
- **Prospect:** *"Sure, send the link."*
- **Founder:** *"It is meetnorva.com. We are currently accepting waitlist signups."*

### Smart Inbox Lead States & Actions
- **Interested:** Explain the product briefly and ask what they need.
- **Asks a question:** Answer using verified product facts only.
- **Requests a link:** Send the tracked website / waitlist / download link.
- **Asks about pricing / competitors:** Share accurate pricing and honest differences.
- **Requests a demo:** Assist with scheduling.
- **Complex / unsupported question:** **Escalate to founder (`Needs review`)** — never guess.
- **Criticism:** Log feedback; respond constructively or let founder handle.
- **No response:** Wait; **never** send nagging follow-ups.
- **Not interested / Opts out:** Mark **Closed** immediately and stop all outreach.

**Inbox Filters:** `All` · `Interested` · `In conversation` · `Needs review` · `Awaiting response` · `Closed`
**Recommended Product Tabs:** `Overview` · `Discover` · `Engage` · `Inbox` · `Content` · `Leads` · `Analytics`

---

## 4. Platform Constraints & 3-Phase Roadmap (X)

### What Is Possible vs. Prohibited on X
- **Allowed:** Authorized post discovery (within API tier/limits), AI reply & DM drafting with founder review, manual/assisted replies & DMs, scheduled original posts.
- **Conditional:** Opted-in automatic DMs (subject to consent, opt-out, and API permissions); AI-powered automatic replies (subject to explicit X approval).
- **Do Not Implement:** Automatic unsolicited DMs or bulk replies; automated likes, follows, or unofficial browser scripting/scraping.

### Roadmap
- **Phase 1 (MVP — Assisted Growth Agent):** Onboarding, Writing Style DNA, discovery, ranking, reply/DM drafts, manual/assisted publishing, Smart Inbox, original post drafts, basic conversion tracking.
- **Phase 2 (Expanded Workflow):** Authorized scheduling, richer inbox sync, lead management, full attribution, outcome-based targeting.
- **Phase 3 (Conditional Autonomy):** Automate eligible opted-in incoming conversations where X rules permit, with automatic escalation on complex questions and strict opt-out enforcement.

---

## 5. Real-Life Edge Cases Playbook

### A. Discovery & Filtering Edge Cases
1. **Sarcasm, Memes & Jokes:** A user posts *"Love spending 5 hours chasing invoices lol"* sarcastically → Intent classifier checks sentiment/context and **skips** instead of sending an earnest sales reply.
2. **Competitor Promo Threads:** A rival founder tweets *"Just launched our invoice tool!"* → Skip automatically so Norva never hijacks another founder's launch thread.
3. **Old / Stale Threads:** A high-intent post is 14+ days old → Skip or deprioritize; replying weeks later looks automated and rarely converts.
4. **Locked / Protected / Bot Accounts:** Account is engagement-farming, AI-generated, or replies are restricted (`reply_settings` != everyone) → Filter out before drafting.
5. **Wrong Persona Using Same Keywords:** A user complains about an enterprise SAP invoice workflow when your tool is for solo freelancers → ICP filter blocks mismatch.
6. **Language Mismatch:** Post is in a non-supported language or regional slang Norva can't match naturally → Skip or flag for founder.

### B. Drafting & Writing Style Edge Cases
7. **Hallucinated Features / Pricing:** Prospect asks *"Does it integrate with QuickBooks and cost $9/mo?"* when neither is in verified facts → Strict fact-grounding blocks fabrication and escalates to founder.
8. **Brand-New Account With 0 Posts:** User has no X/Reddit history → Start with 1-click tone preset (`Casual`, `Builder`, or `Warm`) or pasted replies/WhatsApp `.txt` without blocking onboarding.
9. **Mixed-Language / Multi-Sender WhatsApp Exports:** Uploaded `.txt` contains 2+ people or Hinglish/slang → Sender picker isolates *only* the founder's messages before extracting Style DNA.
10. **Conflicting "Don't Reply Like This" Rules:** Founder adds *"Never use emojis"* after an earlier casual preset → `style_rules` always override preset defaults.
11. **Repetitive Phrasing Across Threads:** Multiple replies in one day start with the exact same opener → Diversity check varies openings and skips if a reply looks templated.

### C. Publishing, DMs & Safety Edge Cases
12. **Duplicate Outreach / Already Contacted:** Different search queries surface the same user or thread twice → Deduplicate by `author_handle` + `thread_id` + cooldown window so you never double-reply or double-DM.
13. **Closed DMs / Follower-Only DMs:** Prospect's X DMs are closed → Do not fail silently; fall back to a polite public reply asking if they'd like the link.
14. **Ghosting / No Reply:** Prospect doesn't answer after a DM or public reply → Hold in `Awaiting response`; **never** auto-send "Just bumping this!" spam.
15. **Hard Opt-Out / "Stop":** User replies *"Not interested"*, *"Stop messaging me"*, or blocks → Add to global per-workspace suppression list (`do_not_contact`) permanently.
16. **Deleted or Edited Original Post:** Prospect deletes their tweet between discovery and publish → Re-verify post existence right before publishing; abort cleanly if missing.
17. **API Rate Limits / 429 / Auth Expiry:** X/Reddit token expires or hits rate limits → Pause queue safely, preserve drafts, and notify founder to reconnect OAuth.
18. **Link Shadowbanning / Spam Filters:** Dropping raw URLs in consecutive public replies triggers spam filters → Lead with link-free help first; only share `/r/` link on follow-up or in DM.

### D. Smart Inbox & Escalation Edge Cases
19. **Angry / Critical Replies:** User replies *"This is spam"* or criticizes the product → Never argue automatically; log as `Criticism` and pause automated replies on that thread.
20. **Legal, Security, Refund, or Enterprise Questions:** Prospect asks about SOC2, GDPR DPA, refunds, or custom contracts → Auto-route to `Needs review` for founder response.
21. **Rapid Multi-Message Burst from Prospect:** Prospect sends 3 separate DMs in 20 seconds (*"hey"*, *"does it work on m1 mac?"*, *"how much?"*) → Debounce/bundle all recent messages into a single coherent draft instead of sending 3 separate replies.

### E. Conversion & Attribution Edge Cases
22. **Bot / Link-Preview Crawler Clicks:** X/Slack/Discord/WhatsApp link unfurlers fetch `/r/<ref>` immediately after posting → Filter known crawler User-Agents and headless bots so click counts stay real.
23. **Download Started vs. Completed / Waitlist Double-Submit:** User clicks `.dmg` link twice or refreshes waitlist thank-you page → Deduplicate conversion events by `session/email` + `tracking_ref`.
24. **Dark Social / Direct Brand Search:** Prospect reads your reply on X, doesn't click `/r/`, and later Googles your product directly → Report attributed conversions separately from unattributed direct signups; never fake attribution.

### F. Account, Context & Multi-Channel Edge Cases
25. **Founder Replies Manually Outside Norva:** Founder answers a DM or tweet directly from the X mobile app → Sync latest thread state before drafting/sending so Norva never double-replies over the founder.
26. **Context Inside Images, Videos, or Quote-Tweets:** Prospect asks *"How do I fix this?"* with a screenshot or quoted tweet → If Norva cannot read the attached media or quoted parent post, mark `Needs review` instead of guessing from 4 words.
27. **Unnatural 3 AM / Non-Stop Timestamps:** Posting at 3:15 AM every night in the founder's local timezone looks automated → Respect founder quiet/active hours when scheduling.
28. **Co-Founder / Multi-Account Collision:** Two co-founders run campaigns for the same startup → Share a workspace-level `contacted_users` lock so both accounts never pitch the same person.
29. **Account Verification Lock / Sudden Throttle:** Account hits an X challenge or sudden zero-impression throttle → Auto-pause all outgoing actions immediately and alert the founder.

import type { Deliverable } from "../types";

const LEGAL_NOTE = "Not legal advice. If a deadline is involved, talk to a legal aid or housing service.";
const MONEY_NOTE = "Not financial advice. Example figures. If a debt is in collections or a shutoff is imminent, talk to a nonprofit credit counselor or legal aid.";

// ---------- MONEY ----------

export const MONEY_ORDER_ROWS_BY_TAG: Record<string, Deliverable> = {
  SNOWBALL: {
    kind: "rows",
    label: "THE PAYOFF ORDER",
    rows: [
      ["1. CARD B, 19%, $900", "Pay $200/mo, clears month 5"],
      ["2. CARD A, 28%, $2,400", "Roll to $325/mo, clears month 13"],
      ["3. CAR LOAN, 6%, $7,100", "Then $650/mo, clears month 25"],
    ],
    note: "Example balances. Swap in yours and the order rule still holds.",
  },
  AVALANCHE: {
    kind: "rows",
    label: "THE PAYOFF ORDER",
    rows: [
      ["1. CARD A, 28%, $2,400", "Pay $325/mo, clears month 9"],
      ["2. CARD B, 19%, $900", "Roll to $400/mo, clears month 11"],
      ["3. CAR LOAN, 6%, $7,100", "Then $650/mo, clears month 24"],
    ],
    note: "Example balances. Swap in yours and the order rule still holds.",
  },
  HYBRID: {
    kind: "rows",
    label: "THE PAYOFF ORDER",
    rows: [
      ["1. CARD B, 19%, $900", "Quick kill at $450/mo, clears month 3"],
      ["2. CARD A, 28%, $2,400", "Roll to $325/mo, clears month 11"],
      ["3. CAR LOAN, 6%, $7,100", "Then $650/mo, clears month 23"],
    ],
    note: "Example balances. Swap in yours and the order rule still holds.",
  },
};

export const MONEY_LEAKS_LIST_BY_TAG: Record<string, Deliverable> = {
  "QUICK PASS": {
    kind: "list",
    label: "WHAT TO CANCEL",
    sections: [
      { heading: "STREAMING", items: [
        "HBO Max, 15.99 a month, cancel in account settings on the web not the app",
        "Apple TV Plus, 9.99 a month, cancel in Settings then Subscriptions on your phone",
      ] },
      { heading: "APPS", items: [
        "Meditation app annual renewal, 69.99 a year, cancel in the app store subscriptions list before the renewal date",
      ] },
    ],
  },
  "RATE CHECK": {
    kind: "list",
    label: "WHAT TO CANCEL AND WHAT TO REQUOTE",
    sections: [
      { heading: "BANK FEES", items: [
        "Checking monthly maintenance fee, 12 a month, call the number on the back of the card and ask to waive it, use the APR call script in the ask step as your template",
        "Debit foreign transaction fee, 3 percent per swipe, switch daily spend to the no-fee card you already have",
      ] },
      { heading: "INSURANCE", items: [
        "Auto premium not requoted in three years, pull two competing quotes online and send them to your current insurer for a match",
      ] },
    ],
  },
  "FULL AUDIT": {
    kind: "list",
    label: "WHAT TO CANCEL, REQUOTE, AND TRANSFER",
    sections: [
      { heading: "STREAMING", items: [
        "HBO Max, 15.99 a month, cancel on the web not the app",
        "Apple TV Plus, 9.99 a month, cancel in Settings then Subscriptions on your phone",
        "Peacock, 5.99 a month, cancel on the web",
      ] },
      { heading: "APPS", items: [
        "Meditation app, 69.99 a year, cancel in the app store subscriptions list",
        "Language app annual, 89.99 a year, cancel in the app store subscriptions list",
      ] },
      { heading: "BANK FEES", items: [
        "Checking maintenance fee, 12 a month, call and ask to waive",
        "Debit foreign transaction fee, switch to the no-fee card",
      ] },
      { heading: "INSURANCE", items: [
        "Auto premium requote from two competitors, forward to current insurer",
      ] },
      { heading: "HIGH APR", items: [
        "Card A at 28 percent, 2,400 balance, call for a rate reduction using the ask step script",
      ] },
      { heading: "BALANCE TRANSFER", items: [
        "Apply for a 0 percent for 15 months transfer at your existing bank, move the 2,400 from Card A, pay the 3 percent fee once instead of 28 percent for a year",
      ] },
    ],
  },
};

export const MONEY_ASK_TEXT_BY_TAG: Record<string, Deliverable> = {
  "ONE CALL": {
    kind: "text",
    label: "THE APR REDUCTION CALL, READ ALOUD",
    body:
`Hi, I've been a customer for [X] years and I'd like to request a rate reduction on my card ending in [XXXX].

[ Pause. Let them look up the account. ]

My APR is currently 28 percent, and I've seen offers as low as 14 percent from competitors.

I'd like to keep this card, but I need the rate to come down to stay.

What can you do for me today?`,
    note: MONEY_NOTE,
  },
  "THE TRIO": {
    kind: "text",
    label: "THREE CALLS, SAME SKELETON",
    body:
`CALL 1, INTERNET
Hi, I've been a customer for [X] years, and my bill is at 89 dollars.
[ Pause. ]
I'm seeing new-customer offers at 55 in my zip code.
I'd like to stay, but I need the price to match. What retention offers can you pull today?

CALL 2, PHONE
Hi, I've been on the same plan for [X] years, paying 95 a month.
[ Pause. ]
The current promotion for the same plan is 70.
What can you do to match it on my line today?

CALL 3, INSURANCE
Hi, I'd like to review my auto policy. My premium is [X] and I have two competing quotes at roughly 12 percent lower.
[ Pause. ]
I'd like to stay if you can match the lower number. Can you requote?`,
    note: MONEY_NOTE,
  },
  "CAMPAIGN": {
    kind: "text",
    label: "THE WEEK OF ASKS, IN ORDER",
    body:
`Day 1, Monday: bank monthly fee waiver. One line, aim from 12 to 0.
Day 2, Tuesday: APR reduction on Card A. Read the ONE CALL script, aim from 28 to 19 percent.
Day 3, Wednesday: internet retention. Aim from 89 to 55.
Day 4, Thursday: cell plan match. Aim from 95 to 70.
Day 5, Friday: auto insurance requote. Aim 12 percent lower.

Easiest first on purpose. By Friday you have said the same three sentences four times and it will not feel hard.`,
    note: MONEY_NOTE,
  },
};

// ---------- PAPER TRAIL ----------

export const PAPERTRAIL_FINEPRINT_TEXT_BY_TAG: Record<string, Deliverable> = {
  "FOUND IT": {
    kind: "text",
    label: "THE AMENITY FEE EMAIL, READY TO SEND",
    body:
`Subject: New amenity fee on renewal

Hi [Property Manager],

Reviewing the renewal, I noticed a 150 dollar amenity fee that was not in my current lease. Amenity use has not changed, so I'd like to renew without this fee added. Please confirm the fee can be removed before I sign.

Thanks,
[Your name]`,
    note: LEGAL_NOTE,
  },
  "COUNTER": {
    kind: "text",
    label: "THE COUNTER AT 3 PERCENT",
    body:
`Subject: Renewal at 3 percent

Hi [Property Manager],

Thanks for the renewal offer. I'd like to counter at 3 percent rather than 6 percent. Four comparable units within three blocks are currently listed below the proposed rate:

    123 Main St, 2BR, listed at [$X]
    456 Elm Ave, 2BR, listed at [$X]
    789 Oak Blvd, 2BR, listed at [$X]
    321 Pine St, 2BR, listed at [$X]

I've been a reliable tenant and would like to stay. Can we meet at 3 percent?

Thanks,
[Your name]`,
    note: LEGAL_NOTE,
  },
  "DEEP READ": {
    kind: "text",
    label: "THREE FINDINGS, WITH CLAUSE REFERENCES",
    body:
`Finding 1, clause 8.2. A new amenity fee of 150 dollars was added on renewal. It is not present in the current lease. Ask for it to be removed.

Finding 2, clause 14.1. Auto renew with a 60 day notice window. If written notice is not given by 60 days before expiration, the lease renews at the market rate. Put the notice deadline on the calendar the day you sign.

Finding 3, clause 22.4. A tenant repair clause shifts appliance and HVAC repair costs to you above 100 dollars. Ask for a 300 dollar threshold, or removal of the clause, and get any pre-existing conditions documented in writing on move-in.`,
    note: LEGAL_NOTE,
  },
  "THE WORKS": {
    kind: "text",
    label: "BOTH EMAILS, IN ORDER",
    body:
`SEND FIRST, the amenity fee email.

Subject: New amenity fee on renewal

Hi [Property Manager],

Reviewing the renewal, I noticed a 150 dollar amenity fee that was not in my current lease. Amenity use has not changed, so I'd like to renew without this fee added. Please confirm the fee can be removed before I sign.

Thanks,
[Your name]

--------------------------------

SEND SECOND, after the fee response, the counter.

Subject: Renewal at 3 percent

Hi [Property Manager],

Thanks for the renewal offer. I'd like to counter at 3 percent rather than 6 percent. Four comparable units within three blocks are currently listed below the proposed rate:

    123 Main St, 2BR, listed at [$X]
    456 Elm Ave, 2BR, listed at [$X]
    789 Oak Blvd, 2BR, listed at [$X]
    321 Pine St, 2BR, listed at [$X]

I've been a reliable tenant and would like to stay. Can we meet at 3 percent?

Thanks,
[Your name]`,
    note: LEGAL_NOTE,
  },
};

export const PAPERTRAIL_SWEEP_LIST_BY_TAG: Record<string, Deliverable> = {
  "OBVIOUS THREE": {
    kind: "list",
    label: "THE SWEEP",
    sections: [
      { heading: "STREAMING", items: [
        "Netflix, 15.49 a month, cancel in account settings on the web not the app",
        "Disney Plus, 13.99 a month, cancel in account settings on the web",
      ] },
      { heading: "APPS", items: [
        "Meditation app, 69.99 a year, cancel in the app store subscriptions list",
      ] },
    ],
  },
  "DEEP CUT": {
    kind: "list",
    label: "THE SWEEP",
    sections: [
      { heading: "STREAMING", items: [
        "Netflix, 15.49 a month, cancel on the web",
        "Disney Plus, 13.99 a month, cancel on the web",
        "Peacock, 5.99 a month, cancel on the web",
      ] },
      { heading: "CLOUD", items: [
        "iCloud 200 GB, 2.99 a month, keep this one",
        "Google One 200 GB, 2.99 a month, cancel in Google account settings, this is the duplicate",
      ] },
      { heading: "APPS", items: [
        "Meditation app, 69.99 a year",
        "Language app annual, 89.99 a year",
        "Photo editor pro, 4.99 a month, cancel in the app store subscriptions list",
      ] },
    ],
  },
  "FORENSIC": {
    kind: "list",
    label: "THE FULL ACCOUNT SWEEP",
    sections: [
      { heading: "STREAMING", items: [
        "Netflix, Disney Plus, Peacock, cancel on the web",
      ] },
      { heading: "CLOUD", items: [
        "Duplicate 200 GB plan, cancel the Google one, keep the iCloud",
      ] },
      { heading: "APPS", items: [
        "Meditation app annual, language app annual, photo editor pro, all in the app store subscriptions list",
      ] },
      { heading: "GYMS AND MEMBERSHIPS", items: [
        "Gym from your previous address, 39 a month, call to cancel and use the retention script if they try to save you",
      ] },
      { heading: "SHOPPING", items: [
        "Two clothing subscription boxes, 45 a month each, cancel in account settings on the web",
      ] },
      { heading: "INSURANCE ADD-ONS", items: [
        "Phone insurance you have never claimed, 12 a month, drop it from your carrier account",
      ] },
    ],
  },
};

export const PAPERTRAIL_PUSHBACK_TEXT_BY_TAG: Record<string, Deliverable> = {
  "FRIENDLY": {
    kind: "text",
    label: "THE TWO SENTENCE EMAIL",
    body:
`Subject: Quick question on the [$X] charge

I noticed a [$X] charge on [date] that I don't recognize and would like removed. Can you look into it and confirm?`,
    note: LEGAL_NOTE,
  },
  "FIRM": {
    kind: "text",
    label: "THE DISPUTE LETTER",
    body:
`[Date]

Re: Dispute of charges under lease clause 12

Dear [Property Manager],

Under clause 12 of my lease, disputed charges must be documented and remedied within 14 days of written notice. This letter serves as that notice.

The charge in question is [$X] for [item], dated [date]. Under clause 12, the appropriate remedy is either documentation showing the charge is valid, or removal of the charge from the account.

Please provide one of the two by [date + 14 days]. If no response is received, I will treat the charge as removed and pay the remaining balance without it.

Sincerely,
[Your name]`,
    note: LEGAL_NOTE,
  },
  "CAMPAIGN": {
    kind: "text",
    label: "THE RETENTION SCRIPT, EIGHT LINES",
    body:
`1. Hi, I've been a customer for [X] years and my monthly bill is [$X].
2. I'm reviewing my subscriptions and this one is on the list to cancel today.
3. I'd like to stay, but I need the price to come down to match what I'm seeing elsewhere.
4. Specifically, [competitor] is offering [$X] for the same service.
5. [ Say nothing. Wait. ]
6. What retention offers do you have available on my account today?
7. If the first offer is not enough: I appreciate that, but it's still above [$X]. Is there anything else you can do?
8. If the final offer is still above target: I understand. Please proceed with the cancellation.`,
    note: LEGAL_NOTE,
  },
};

// ---------- CAREER ----------

export const CAREER_STORY_ROWS_BY_TAG: Record<string, Deliverable> = {
  "STRAIGHT": {
    kind: "rows",
    label: "THE STORY, IN THREE BEATS",
    preface: "Say it out loud until it takes 45 to 60 seconds, then stop rehearsing. A story pulls you toward something, never away from something.",
    rows: [
      ["THE RECORD", `"In my current role I [strongest quantified result], and over [time] I became the person the team came to for [specific thing]."`],
      ["THE CEILING", `"I have taken that as far as this seat allows. The next version of that work is [target scope], and I have already done it in miniature when [specific moment you operated above your title]."`],
      ["THE ASK", `"That is why this role at [company] fits. You need [requirement from the posting], and I have been doing exactly that, just without the title yet."`],
    ],
    coachNote: "You are not asking for a promotion, you are reporting one that already happened informally. Move for the scope; switchers currently gain about 6.6 percent versus 4.4 for stayers, so let the raise be the floor, not the story.",
    dataLabel: "THESE ARE THE BEATS. YOUR SENTENCES GET WRITTEN FROM YOUR REAL HISTORY WHEN LIVE MODE ARRIVES.",
  },
  "REFRAME": {
    kind: "rows",
    label: "THE STORY, IN THREE BEATS",
    preface: "Say it out loud until it takes 45 to 60 seconds, then stop rehearsing. A story pulls you toward something, never away from something.",
    rows: [
      ["WHAT I INHERITED", `"When I started, [the situation as it was: the mess, the gap, the thing nobody owned]."`],
      ["WHAT I BUILT", `"I built [the system, process, relationship, or fix], and the measurable result was [number: time saved, volume handled, money, people]."`],
      ["WHAT I BUILD NEXT", `"I keep choosing the building work, and this role is a bigger version of it: [name the thing at the target company you would build]."`],
    ],
    coachNote: "Your job history is not a list of chairs you sat in, it is a list of rooms that changed because you were in them. The raw material comes from a brag document, and if you do not have one yet, thirty minutes with your sent email folder will find it.",
    dataLabel: "THESE ARE THE BEATS. YOUR SENTENCES GET WRITTEN FROM YOUR REAL HISTORY WHEN LIVE MODE ARRIVES.",
  },
  "ADJACENT": {
    kind: "rows",
    label: "THE STORY, IN THREE BEATS",
    preface: "Say it out loud until it takes 45 to 60 seconds, then stop rehearsing. A story pulls you toward something, never away from something.",
    rows: [
      ["THE THROUGH LINE", `"My job for [X years] has been [function in plain skill terms], and the results were [one or two numbers]. That job exists in your industry too, under the name [their term for it]."`],
      ["THE TURNING POINT", `"The moment I started aiming here was [specific project, problem, or conversation that pulled you toward this industry], and since then I have [the two or three concrete things you did to learn the industry]."`],
      ["WHY YOUR INDUSTRY", `"I am changing one thing, the industry, and keeping the thing I am proven at. [Company] specifically, because [one researched reason]."`],
    ],
    coachNote: "Change one variable at a time and keep the other as proof. Skills-first hiring has made this hop structurally easier than it feels; the realistic first hops are the high-overlap ones.",
    dataLabel: "THESE ARE THE BEATS. YOUR SENTENCES GET WRITTEN FROM YOUR REAL HISTORY WHEN LIVE MODE ARRIVES.",
  },
  "PIVOT": {
    kind: "rows",
    label: "THE STORY, IN THREE BEATS",
    preface: "Say it out loud until it takes 45 to 60 seconds, then stop rehearsing. A story pulls you toward something, never away from something.",
    rows: [
      ["THE TURNING POINT", `"I did not wake up wanting to leave [old field]. What happened is [the specific project or task you kept volunteering for], and I could not stop doing it."`],
      ["THE PROOF", `"So I tested it before asking anyone to bet on me: [the experiments: freelance piece, volunteer project, course, informational conversations]. The result was [what you produced and what it showed]."`],
      ["THE THROUGH LINE", `"The core of the new role is [skills the target runs on], and I have been doing those for years as [old role], where [one quantified example]. What is new is the context, not the muscles."`],
    ],
    coachNote: "Nobody reasons their way into a pivot from the outside; the people who make it act first through small experiments while still employed. Full reinventions run two to four years, so this story also needs a bridge role in the middle, a paid position mixing old credibility with the new field. Name the bridge and aim at that.",
    dataLabel: "THESE ARE THE BEATS. YOUR SENTENCES GET WRITTEN FROM YOUR REAL HISTORY WHEN LIVE MODE ARRIVES.",
  },
};

export const CAREER_MATERIALS_TEXT_BY_TAG: Record<string, Deliverable> = {
  "ATS-SAFE": {
    kind: "text",
    label: "THE MASTER RESUME SKELETON",
    body:
`Marcus here. One rule before the skeleton: your experience is not the problem, your translation is. Every claim gets a story behind it or it comes off the page.

MASTER RESUME SKELETON

[NAME]
[City, State] | [phone] | [email] | [linkedin.com/in/you]
(Contact info lives in the document body, never in the header or footer object.)

SUMMARY (2 lines, only if it says something a title cannot)
[Target role] with [X years] in [field]. [One quantified proof point.]

EXPERIENCE
[Job Title], [Company] | [Month Year] to [Month Year]
- Bullet pattern: Accomplished [X] as measured by [Y] by doing [Z]. Example rewrite: "studied financial performance and made investment recommendations" becomes "improved portfolio performance by 12 percent (1.2M dollars) over one year by refining cost of capital calculations."
- Not "managed a website" but "revamped help desk ticket system, reducing average response time by 25 percent."
- No number? Write the qualitative accomplishment: "became go-to staff member for relaying complicated medical information." Never invent a figure. A modest true number beats an impressive vague one.
- 3 to 6 bullets per recent job, strongest first. Mark every line D for duty or A for accomplishment; duties get rewritten or cut.

EDUCATION
[Degree], [School], [Year]

SKILLS
[Plain text list mirroring the exact nouns of your target postings, once each, honestly. Spell out acronyms once: Search Engine Optimization (SEO).]

HOW THE ROBOTS ACTUALLY READ THIS

Forget everything the resume mills told you. No major ATS silently grades your resume and rejects it; applications are reviewed by real people, usually in the order received, and instant rejections come from knockout questions a human configured. What the software really does is parse your file into a database recruiters search. So three things matter. Format for the parser: one column, no tables, no text in headers or footers, no skill-bar graphics, standard headings, Month Year dates; in a published eight-parser test, two-column layouts failed in 7 of 8 systems and header contact info was missed by up to 6 of 8. Free self-test: select all, copy, paste into a plain text file; if it reads in order, you pass. Write for the search box: recruiters search for presence, not frequency, so keyword stuffing and white text read as dishonesty in the parsed view. Then write for the human: the first look averages about 7 seconds and lands on titles, employers, and dates, so the top third of page one is the whole ballgame. One honest caveat: at some large employers an AI layer now ranks candidates. The countermove is not tricks, it is literal alignment with every stated requirement, plus a human channel around the ranking. And zero typos; more than half of resumes have them, and they are the cheapest fix in this entire kit.`,
    dataLabel: "THIS SKELETON BECOMES A DRAFT OF YOUR RESUME WHEN LIVE MODE CAN READ YOURS.",
  },
  "THE SET": {
    kind: "text",
    label: "THREE VARIANTS ON ONE CORE",
    body:
`One master document, longer than anything you send, holding every accomplishment bullet you own. Each variant is 15 minutes of editing, never a rewrite. The core never changes: name block, education, employment chronology with true titles and dates that match your LinkedIn exactly, because mismatches are a named disqualifier for recruiters. The swap layer changes per posting: the 2-line summary naming the target role, bullet selection keeping the 60 to 80 percent that match with the most relevant first, and the skills line mirroring the posting's exact terms for skills you genuinely have. The cap is three variants, one per target role type. More is procrastination wearing a work costume. Why bother: tailored resumes converted at roughly twice the rate of untargeted ones in an analysis of over a million tracked applications. Mirroring language is packaging; inventing content is lying, and we do not do it.`,
    dataLabel: "THE SWAP LAYER NEEDS 5 TO 10 REAL POSTINGS FOR YOUR TARGET ROLE. LIVE MODE READS THEM.",
  },
  "PROOF-LED": {
    kind: "text",
    label: "THE ONE PAGE PROOF, LINKED FROM THE TOP OF THE RESUME",
    body:
`For the career changer whose resume cannot carry the whole argument. One page, four blocks, every claim checkable.

[NAME]: Proof of work for [target role]
One sentence: the claim this page exists to support.

PROOF BLOCK 1 to 3 (each):
What it was: [project, volunteer engagement, freelance task, internal project]
What I did: [2 lines, specific actions]
What happened: [the result, with a number where one exists]
See it: [link or artifact]

THE HONEST GAP LINE
"I have not yet done [X] in a professional setting. Here is what I am doing about it: [course, conversations, next project]."

Rules: no adjectives doing the work of evidence, no skill bars, no logos. The gap line stays, because the unanswered gap becomes the interviewer's private objection; naming it yourself and laying a plank of real work across it is the move the expensive coaches actually teach. Transferable skills fail when listed as abstractions instead of translated into the target field's outcomes. This page is the translation.`,
    dataLabel: "ONLY WORTH SENDING ONCE EVERY BLOCK LINKS TO SOMETHING REAL.",
  },
};

export const CAREER_PIPELINE_ROWS_BY_TAG: Record<string, Deliverable> = {
  "THE FLOOR": {
    kind: "rows",
    label: "THE TRACKER",
    preface: "Three facts anchor everything here. Referrals were about 6 percent of applications but 29 percent of hires in the best study we have. Only about 8.5 percent of cold outreach gets any response, and one follow-up lifts replies by two thirds. The average search runs about 6.6 months and two thirds of applications get no response at all. Silence is the market, not a verdict.",
    rows: [
      ["COLUMNS", "Date | Company | Role | Resume variant | Channel | Warm contact found | Posting age | Follow-up due (day 10 to 14) | Status | One lesson"],
      ["EXAMPLE", "Jul 28 | Northfield Health | Data Analyst II | Variant B | Posting + referral note | Y, former colleague | 3 days | Aug 8 | Phone screen booked | Warm note doubled my speed"],
      ["CADENCE", "Ten tailored applications a week, every week, including bad weeks. The sweet spot in tracked data is 10 to 20 per week; people sending 100 plus underperform, and even 9 a week puts you in the top quarter of search activity."],
      ["CADENCE", "Apply early. Review is often in order received, and pipelines close."],
      ["CADENCE", "One follow-up per application at day 10 to 14, then release it."],
      ["MATH", "The expected math, so silence does not read as failure: roughly 3 to 6 interviews per 100 applications, about 13 applications per interview at average quality, first interview around week three. Review your materials after 20 to 30 true silences, not after 5."],
      ["CHECK", "Monthly funnel check: zero interviews per 25 applications means fix the translation. Interviews but no finals means rehearse the story."],
    ],
    note: "The status column is the denominator. Sent is a status. No reply is a status.",
    dataLabel: "AVERAGES SHOWN ARE MARKET-WIDE. YOUR FIELD RUNS FASTER OR SLOWER; LIVE MODE CALIBRATES.",
  },
  "SNIPER": {
    kind: "text",
    label: "THE OUTREACH",
    preface: "Three facts anchor everything here. Referrals were about 6 percent of applications but 29 percent of hires in the best study we have. Only about 8.5 percent of cold outreach gets any response, and one follow-up lifts replies by two thirds. The average search runs about 6.6 months and two thirds of applications get no response at all. Silence is the market, not a verdict.",
    body: `Five target companies a week. For each, apply to the posted role and, the same day, send one short note to a human on that team. Write all outreach in one Sunday evening sitting of about 45 minutes; Sunday sends with a day-nine follow-up is the rhythm that survives a job. Avoid Friday and Saturday sends.

The outreach note, under 75 words, read it aloud before sending. The pattern, with a real example:

"Dear Sharon, I'm Shilpa Sharma, a trainee at NCI. I got your contact information from the NIH Alumni Database. I'm trying to learn more about science policy as a career path and your insights would be greatly appreciated. Do you have 15-20 minutes to chat with me about your experience?"

Your version: line one, who you are and the shared connection. Line two, what you are exploring, one specific interest plus one general. Line three, the ask, ending in a question mark. Over half the words should be about them. No resume attached, no mention of openings. On LinkedIn, stay under 400 characters.

The follow-up, one time only, about a week later: "Hi [name], I know inboxes are brutal, so one quick resend. I'm exploring [field] and would value 15 minutes on how you got to [their role]. Would a short call in the next two weeks work?"

After two silences, move on without resentment.`,
    dataLabel: "AVERAGES SHOWN ARE MARKET-WIDE. YOUR FIELD RUNS FASTER OR SLOWER; LIVE MODE CALIBRATES.",
  },
  "WARM PATH": {
    kind: "rows",
    label: "THE LOOP",
    preface: "Three facts anchor everything here. Referrals were about 6 percent of applications but 29 percent of hires in the best study we have. Only about 8.5 percent of cold outreach gets any response, and one follow-up lifts replies by two thirds. The average search runs about 6.6 months and two thirds of applications get no response at all. Silence is the market, not a verdict.",
    rows: [
      ["COLUMNS", "Contact | Company | Affiliation | Sent | Replied | Call date | Notes | Names they gave me | Thank-you sent (within 1 day) | Update sent (2 to 3 weeks) | Referral status"],
      ["CADENCE", "Three outreach messages a week, one 20-minute call a week, buffer after every call. Built for the introvert case; never two calls a day at first."],
      ["CADENCE", "Build a list of 15 contacts across your targets before judging results. Below that, variance lies."],
      ["CADENCE", "Spend outreach on moderately weak ties: former colleagues and alumni, not close friends or strangers. The largest causal study ever run found acquaintances drive the most job mobility."],
      ["CADENCE", "Most replies land within a day. Check for two days, then let it go."],
      ["QUESTION 1", "\"What is changing in [field] that someone entering now should understand?\""],
      ["QUESTION 2", "\"What skills actually separate people who do well in this work?\""],
      ["QUESTION 3", "\"What does your Tuesday actually look like?\""],
      ["QUESTION 4", "\"Is there anyone else you would suggest I speak with?\" (This is how one conversation becomes three. Never skip it.)"],
      ["QUESTION 5", "\"If you were me, coming from [background], what would you do next?\""],
    ],
    note: `You talk 20 percent of the time. You watch the clock. You never pivot to "are you hiring." If it went well and a role exists: "I'm planning to apply for [role]. Would you feel comfortable referring me, or is there a better way to go about it?" Thank-you within a day; a short update weeks later is what turns a contact into an advocate.`,
    dataLabel: "AVERAGES SHOWN ARE MARKET-WIDE. YOUR FIELD RUNS FASTER OR SLOWER; LIVE MODE CALIBRATES.",
  },
};

// ---------- SIDE HUSTLE ----------

export const HUSTLE_ANGLE_ROWS_BY_TAG: Record<string, Deliverable> = {
  "NEIGHBORLY": {
    kind: "rows",
    label: "THE OFFER",
    rows: [
      ["Price", "45 dollars per custom cake, 60 for tiered"],
      ["Unit", "8 inch round, serves 10 to 12"],
      ["Slots per week", "2, both delivered Saturday morning"],
      ["Delivery radius", "2 miles from your address"],
      ["What's included", "Design consult by text, delivery, one candle"],
    ],
  },
  "CLASSIC": {
    kind: "rows",
    label: "THE OFFER",
    rows: [
      ["Price", "8 dollars per slice, 60 for a whole 8 inch cake"],
      ["Unit", "40 units baked Friday night"],
      ["Slots per week", "1 morning, Saturday 8am to 1pm"],
      ["Delivery radius", "Sold on site at the market"],
      ["What's included", "Table, sign, tastes, cash and card accepted"],
    ],
  },
  "RECURRING": {
    kind: "rows",
    label: "THE OFFER",
    rows: [
      ["Price", "8 dollars per loaf"],
      ["Unit", "One sourdough loaf, weekly delivery"],
      ["Slots per week", "20 loaves at cap"],
      ["Delivery radius", "3 miles, porch drop Sunday morning"],
      ["What's included", "Loaf in paper, no packaging waste, no reminder texts needed"],
    ],
  },
  "BOLD": {
    kind: "rows",
    label: "THE OFFER",
    rows: [
      ["Price", "35 dollars per drop unit"],
      ["Unit", "One monthly bake drop, 30 units"],
      ["Slots per week", "3 videos posted Mon, Wed, Fri"],
      ["Delivery radius", "Local pickup only, one 2 hour window"],
      ["What's included", "The bake, a recipe card, one small extra"],
    ],
  },
};

export const HUSTLE_PITCH_TEXT_BY_TAG: Record<string, Deliverable> = {
  "CLEAN": {
    kind: "text",
    label: "THE ONE LINER",
    body: `Small batch birthday cakes baked to order and delivered on Saturdays only.`,
  },
  "HOOK": {
    kind: "text",
    label: "THE PLAYFUL HOOK",
    body: `Your birthday cake deserves better than grocery store frosting.`,
  },
  "STORY": {
    kind: "text",
    label: "THE ORIGIN STORY",
    body:
`My grandmother taught me to bake sourdough on Sunday afternoons, one loaf at a time, never rushed. I bake in small batches because that is the only way I know how, and because the neighborhood is where a good cake should come from. Two cakes a weekend, delivered by hand, ordered by text. That is the whole thing.`,
  },
  "VOICE": {
    kind: "text",
    label: "THREE EXAMPLE CAPTIONS",
    body:
`Caption 1, Monday
Oven's name is Gwendolyn. Gwendolyn ran hot today. Two batches of shortbread got a tan, the third got the crown. Guess which one is going to Anna's birthday.

Caption 2, Wednesday
Testing a lemon olive oil cake for the drop. Rule I made up: if it can't survive a bike ride, it can't be on the menu. This one survived. Barely.

Caption 3, Friday
Two cakes out this weekend. One vanilla with strawberry, one chocolate with brown butter. Both spoken for. Waitlist opens Monday, first ten only.`,
  },
};

export const HUSTLE_LAUNCH_LIST_BY_TAG: Record<string, Deliverable> = {
  "$0 SPEND": {
    kind: "list",
    label: "WHERE TO POST",
    sections: [
      { heading: "FACEBOOK GROUPS", items: [
        "Search Facebook for 'buy nothing' plus your neighborhood name, post once with two photos and your price",
      ] },
      { heading: "COMMUNITY", items: [
        "Search for your neighborhood's parents group on Facebook, ask an admin to allow one intro post",
      ] },
      { heading: "SCHOOL LISTS", items: [
        "Ask the local PTA to add a one line mention in the next newsletter, offer 10 percent off the first order for the school community",
      ] },
    ],
  },
  "ORGANIC": {
    kind: "list",
    label: "WHERE TO POST",
    sections: [
      { heading: "REELS CADENCE", items: [
        "Post one 30 second bake three times a week: Monday full bake, Wednesday the mistake, Friday the finished cake",
      ] },
      { heading: "HASHTAGS", items: [
        "Tag every post with your city name plus 'baker', plus your neighborhood name plus 'eats'",
      ] },
      { heading: "BIO", items: [
        "Bio line: the 12 word one liner from the pitch step, plus a link tree with the order form and preorder drop signup",
      ] },
    ],
  },
  "BOOSTED": {
    kind: "list",
    label: "WHERE TO POST AND THE AD",
    sections: [
      { heading: "AD COPY", items: [
        "Headline: Small batch birthday cakes in [neighborhood]",
        "Body: Ordered by text, delivered by me, two slots a weekend. Tap to see this week's flavors.",
        "Call to action: Learn more",
      ] },
      { heading: "PHOTO BRIEF", items: [
        "One overhead shot of a finished cake on a wooden table, natural window light from the left, no props except a linen napkin, shot at 11am for warm side light",
      ] },
      { heading: "TARGETING", items: [
        "Radius 2 miles from your address, ages 25 to 55, interest birthdays or gift ideas, budget 50 dollars total across 5 days",
      ] },
    ],
  },
  "TRADE": {
    kind: "list",
    label: "WHERE TO POST AND WHO TO TRADE WITH",
    sections: [
      { heading: "OUTREACH LIST", items: [
        "List 5 local foodie Instagram accounts with 3 to 10 thousand followers who post from your city",
      ] },
      { heading: "THE DM", items: [
        "I'd love to send you a free cake in exchange for one honest post if you enjoy it. No obligation to post if it isn't for you.",
      ] },
      { heading: "THE HANDOFF", items: [
        "If yes, deliver Friday, ask them to post Saturday when they cut it, tag your account",
      ] },
    ],
  },
};

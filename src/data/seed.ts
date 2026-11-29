/* Sample projects shown on first launch. Content is verbatim from the original prototype,
   with Mac-only wording adapted for every platform. */

export const DOC_WELCOME = `# Welcome to Mark My Words

A quiet place for your words. What you see is plain Markdown, and the file is exactly what you type.

**Your turn:** write a sentence on the line below, then switch to Split to see it rendered beside you.



## Three things worth remembering

- **Search** (⌘K) finds any file, heading or command
- **The sidebar button** shows or hides your projects
- **Focus mode** (⌘.) is just you and the page

## Markdown in thirty seconds

Wrap words in *one star* for emphasis or **two stars** for strong. Use \`backticks\` for code, and [square brackets](https://commonmark.org) for links.

> Quotes start with a greater-than sign.

- [x] Pick a font you like
- [ ] Write teh first line of something new
- [ ] Switch to Read to see it back

| Mode  | Shortcut | Best for            |
|-------|----------|---------------------|
| Write | ⌘1       | Drafting            |
| Split | ⌘2       | Checking formatting |
| Read  | ⌘3       | Reviewing           |

## Your files are yours

Every project is a folder of plain Markdown files. Export any note as Markdown, HTML or PDF, and nothing ever leaves your device unless you share it.
`;

export const DOC_CH1 = `# Chapter One: Arrival

The ferry left her at the end of the pier with two suitcases and a letter she had read so many times the folds had gone soft.

> Keep the lamp lit. Everything else can wait.

Mara counted the steps up to the lighthouse. One hundred and twelve, each worn into a shallow bowl by a century of boots. At the top the door was unlocked, which she found she had expected.

It was really very quiet, and she just stood there for what actually felt like a long time.

Inside, the lamp room smelled of brass polish and paraffin. Somebody had left a mug on the logbook, still faintly warm. She looked at it for a long moment before she understood that she was not, after all, the first to arrive.
`;

export const DOC_CH2 = `# Chapter Two: The Lamp

The lens was taller than she was: a third-order Fresnel, 1897, brass and glass stacked like a beehive. It turned once every ten seconds, the way the manual said it would.

She wound the clockwork at dusk and wrote the time in the log. *18:42. Clear. Wind SW 3.*

Under her entry, in pencil, someone had written: *Welcome, keeper.*
`;

export const DOC_CHARS = `# Characters

## Mara Quinn
Relief keeper, thirty-four. Leaves things unfinished on purpose so she has a reason to come back.

## Tobias Wren
The keeper before her. Kept the log in pencil "so the sea could argue with it."

## The Lamp
Third-order Fresnel lens, 1897. One flash every ten seconds, visible for eighteen nautical miles.
`;

export const DOC_IDEAS = `Ideas, in no particular order

the mug is still warm: who left it?
a logbook written in two hands
storm in chapter four, the power fails, she winds the clockwork by hand
the ferry only comes on Thursdays

Ending? Maybe she doesn't leave.
`;

export const DOC_PLAN = `# Aurora Launch Plan

Launch date: **Tuesday 2 March**. Owner: Product Marketing.

## Goals

1. Ship the Aurora headphones in 14 countries on day one
2. Sell out the first pre-order batch of 20,000 units
3. Keep support response time under 4 hours in launch week

## Timeline

| Phase     | Dates           | Exit criteria               |
|-----------|-----------------|-----------------------------|
| Teaser    | 4 – 22 Jan      | Film cut, site live         |
| Pre-order | 23 Feb – 1 Mar  | Payments tested, FAQ ready  |
| Launch    | 2 Mar           | Stock in all 14 countries   |

## Open tasks

- [x] Lock the colorways: Midnight and Glacier
- [x] Book the launch venue
- [ ] Record the 30-second launch film
- [ ] Write store copy and recieve legal sign-off
- [ ] Brief retail partners
`;

export const DOC_MEET = `# Weekly sync, 18 Nov

**Attendees:** Design, Marketing, Support

## Decisions
- The launch film stays at 30 seconds
- Pre-orders open one week before launch

## Action items
- [ ] Design: final packaging renders by Friday
- [ ] Support: draft answers to the top 10 questions
- [x] Marketing: confirm the venue deposit
`;

export const DOC_CSV = `Item,Owner,Quarter,Cost
Launch film,Marketing,Q1,"$18,500"
Press kit,Marketing,Q1,"$4,200"
Retail displays,Sales,Q1,"$12,750"
Launch event,Marketing,Q1,"$9,800"
Support training,Support,Q4,"$2,300"
Paid social,Marketing,Q1,"$15,000"
Packaging,Design,Q4,"$6,400"
`;

export const DOC_JSON = `{
  "site": "aurora-launch",
  "locales": ["en-US", "en-GB", "de-DE", "ja-JP"],
  "preorder": {
    "opens": "2027-02-23",
    "limitPerCustomer": 2,
    "waitlist": true
  },
  "colors": {
    "midnight": "#141A2E",
    "glacier": "#DDE7F0"
  },
  "analytics": false
}
`;

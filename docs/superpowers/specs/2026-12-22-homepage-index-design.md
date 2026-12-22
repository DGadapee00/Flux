# Homepage: the index

**Status:** design A of three, picked by the owner on 22 December 2026, with a Continue line added.

## What it is for

Get to any course fast, and get back to the last problem in one click. Less on the page.

## The page

- One screen on a computer. The courses are on the left in two columns, grouped by subject. One lab
  picture fills the right.
- Pointing at a subject, or reaching it by keyboard, changes the picture. The caption names the lab
  and opens it.
- A Continue line at the top names the course practised last. It opens the last problem there, with
  the same numbers. A new visitor sees no line.
- On a phone the picture is at the top and the subjects are a list. One subject is open at a time.
- Light mode keeps the picture on black. The labs are dark, so the picture is too.
- Back up and Restore sit in the footer.

## What goes

The seven cards, their line animations, the two helper sentences, the terms, and "a card opens its
latest course". The old card code moves to `docs/history/hub-cards-2026-12/`.

## Approaches weighed

| Way | For | Against |
|---|---|---|
| **A. Index (picked)** | Every course on one screen, least clutter | One picture at a time |
| B. Continue first | Fast return to work | The course list is pushed down |
| C. Wall of pictures | Shows the most | Longest page on a computer |

## Decisions

- The pictures are captured from the labs by `site/scripts/plates.mjs`. Nothing is drawn for the page.
- The type is the courses' own: KaTeX Main for headings, Inter for the rest.
- "Last practised" is the newest `last` time in each course's saved problems. No new storage key.
- A code with no number in it (MOD, BENCH) is not shown. It tells a reader nothing.

## Checks

`site/test/hub.test.js` pins the pictures to real labs and the Continue rule. `npm run smoke` opens
the page at three widths, changes the picture, follows every course link and the Continue link.

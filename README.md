# EL Publishing K–12

A free resource site for English learners from kindergarten through grade 12, with a Daily Academy that builds a new practice set every day.

- **Grade bands:** K–2, 3–5, 6–8 and 9–12, plus pages for teachers and families. Each band lists the EL Publishing resources that fit it, sentence frames and classroom routines.
- **Daily Academy:** for each band, one word of the day and one listening, reading, speaking and writing task. The date picks the items from banks of original practice items in `data.js`, so the set changes every day with no server. Progress stays on each device.
- **The ELPA21 Coach:** `elpa21-coach/index.html`, one self-contained page that coaches every task type in the ELPA21 test specifications for K, 1, 2–3, 4–5, 6–8 and 9–12, with a strategy, a worked model and practice for each and a teacher answer key per band.
- **Campuses:** links to Many Voices Academy, ELPA21 Academy and MAAP Academy.
- **Today in EL:** the teacher page shows the newest articles from the EL Publishing hub's daily feed when the site runs on radan55.github.io.

Files: `index.html` (page and styles), `data.js` (item banks and resource list), `app.js` (daily sets, audio, routing). To add a resource, add a line to `ELP.RES` in `data.js`. To add practice items, add them to a band's `L`, `R`, `S`, `W` or `V` list.

Audio uses the device's own speech voices. Tap Test audio first on phones, and turn off silent mode.

Practice items are original and are not actual ELPA21 test items.

Created by Richard A. Daniel, M.Ed. © 2026 EL Publishing. All rights reserved.

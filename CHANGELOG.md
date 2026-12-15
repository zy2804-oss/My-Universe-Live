# How my universe changed

Newest first. Each entry says what changed and why.

## Version 2, 15 December 2026

### Latest changes

- **The DJ cat leads back.** While a song plays, pressing the cat returns to an empty "What's your mood?". The hint "Back to a new mood" shows when a song starts, then on hover, and stays visible on touch screens. Before, there was no clear way to start again, and the text beside the cat blocked part of it from being pressed.
- A new mood no longer brings back the song that just played.
- **"Add a star" is now "Add New Star"**, with the same settling letters as the main menu. The letters also settle when the button turns into "Close".
- The DJ page fits shorter laptop screens.

### Finding and adding works

- Typing a word now brings up many matches, sorted by category. Before, nothing appeared unless the title was already known.
- A work can be added by hand as a song, album, film, series, book, person, game or theme. Before, a film that was not found could only become a theme.
- Covers and posters are looked up, so nobody has to find a picture.
- Songs have a **Language** field and a first release year.

### Reasons for every suggestion

- Suggestions come from the visitor's own notes and from facts about the work: lyricist, producer, original song, group member.
- Each one says why. Suggestions without a reason were removed.
- When three kept works lead to the same person, the site asks "Who is it?". The example is Taylor Swift's songs and Jack Antonoff.
- "Next three" is now **Refresh**. Keywords can be refreshed too.
- New examples: Anti-Hero, Out of the Woods, and BIGBANG's Sunset Glow, which leads to Taeyang's Eyes, Nose, Lips.

### A new look

- **Home** is meant to feel vast, quiet, mysterious and simple. An earlier draft with a green background and green categories was dizzying, so the sky is now mostly dark, with the aurora at the edges.
- The network of connections stayed the centre of the home page, on a sphere that can be turned.
- One typeface everywhere.
- **Star page** puts the note first, large and without a box, so it invites writing.
- "Look later" is now "Later". The idea of "steps" between stars was dropped.
- **Archive** shows every cover as a square and reacts to scrolling speed.
- **Personal DJ** has its own page, with the cat, one song at a time, and the reason beside it.
- Covers travel from page to page, so moving around feels like one place.

### Files

- `index.html`, `style.css`, `script.js`, `data.js` and `artwork/` keep their places and were rewritten where needed.
- The existing pictures are reused. Two covers have a new square crop.
- New: `library.js`, `films.js`, `store.js`, `mind.js`, `sky.js`, `motion.js`, `cat.js`, `artwork/sky/`, `docs/`.
- The first version moved to `v1/` unchanged apart from its picture paths. Stars saved there stay there; they are not carried into version 2.

## Version 1, 14 December 2026

![First version](docs/first-version.jpg)

The first public version: a rotating sphere of artwork stars, Collections, Archive, and continuous transitions from a star to its page. [Open it](https://zy2804-oss.github.io/My-Universe-Live/v1/).

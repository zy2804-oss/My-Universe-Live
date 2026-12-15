# my universe

A personal star map of songs, films, books, people, games and themes. You keep a work, write what it brings back, and the site looks for the threads between the things you kept.

**Open it:** https://zy2804-oss.github.io/My-Universe-Live/
**First version, still working:** https://zy2804-oss.github.io/My-Universe-Live/v1/
**What changed and why:** [CHANGELOG.md](CHANGELOG.md)

![Home](docs/home.jpg)

## What it does

- **My universe** A sphere of stars to turn and zoom. Each star is a small nebula: its shape is its own, its colour comes from the cover, and it grows as more is written. Lines bend away from the pointer like strings and say why they are there: a fact, my own memory (a brighter line with a light moving along it), or a suggestion (dots).
- **Star page** One work, its details, and a note. Keywords are read from the note and can be refreshed or edited.
- **Explore** Three ways out from a star. Each gives its reason: a line from my own note, or a fact such as the same producer, the original song, or a band member's solo work.
- **Collections** Themes the universe notices by itself. See below.
- **Archive** Everything kept, as a wall of covers.
- **Personal DJ** Say a mood, get one song and the reason for it. Press the cat to go back and say something new.
- **Add New Star** Type a word to search, or add a work by hand in any category.

| Star page | Explore |
| --- | --- |
| ![Star page](docs/star-page.jpg) | ![Explore](docs/explore.jpg) |

## Themes and Collections

A Collection is a Theme that the system finds. What differs is who makes it.

| | Themes | Collections |
| --- | --- | --- |
| Made by | The user | The system, as a curator |
| How | Added by hand | A shared clue is found |
| Needs | Nothing | At least five different stars that share the clue |
| The user's part | Creator | Confirms and edits |
| Ends as | A Theme star | A Theme star, once confirmed |

1. The user keeps works and writes notes.
2. The system looks for a clue that returns: a place, a time, a mood, a scene, a sound, or a part of the user's own life.
3. When at least five different stars share it, a potential collection appears. Each star shows why it belongs: the user's own words, or a fact.
4. The user looks inside, renames it, removes or adds stars, and confirms it or lets it go.
5. It becomes a Theme star, linked to every work in it.

![A potential collection](docs/collection.jpg)

People and works already have stars of their own, so they are never the subject of a collection. Five is the threshold because it keeps out coincidence, and because it makes the moment a surprise that only comes with time.

## How to run it

Plain HTML, CSS and JavaScript. There is nothing to install or build: open `index.html`, or let GitHub Pages serve the folder.

## Files

```
index.html            the page
style.css             how it looks
script.js             the pages and what happens on them
data.js               the first works, how they relate, and the wording
artwork/              pictures
  catalog.js          which picture each first work uses, and where it came from
  dj-cat.webp         the DJ
  sky/                the backgrounds
library.js            a wider shelf of works, and the facts that connect them
films.js              13,026 films with posters, loaded only when someone searches
store.js              what a visitor keeps (in their own browser), covers, online search
mind.js               reads notes, finds the people behind works, gives each suggestion its reason
clues.js              finds collections
sky.js                the sphere and its camera
motion.js             covers that travel between pages, text, menu letters
cat.js                the DJ cat's movement
docs/                 screenshots for this file
v1/                   the first version
```

`index.html`, `style.css`, `script.js`, `data.js` and `artwork/` are where they were in the first version.

## Where information comes from

Search starts with the works that come with the site, then asks iTunes Search, MusicBrainz, Open Library and Wikipedia straight from the browser. No key is needed. The year shown is the first release of that version of the song.

`films.js` is made from [prust/wikipedia-movie-data](https://github.com/prust/wikipedia-movie-data), drawn from Wikipedia, CC BY-SA. Covers and posters belong to their owners; the page each first cover came from is listed in `artwork/catalog.js`.

## Limits

- Notes stay in the visitor's browser. Clearing browser data removes them, and they do not follow to another device.
- On this site, notes are read by the rules in `mind.js`, not by an AI model. When the same files run inside Claude, they can also ask Claude to read a note or look something up.
- The DJ shows sample text where lyrics would go, and links to Spotify and Apple Music instead of playing the song.
- Details for works on the wider shelf were not all checked one by one.

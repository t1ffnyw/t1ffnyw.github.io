# My website

One main page with three sections (Projects, Personal, and Taking in), plus a page for any entry that has more to say. Each entry is a small text file. Built with [Astro](https://astro.build).

## First time on a computer

Install [Node.js](https://nodejs.org) (version 22.23.4 or newer). Then open a terminal in this folder and run:

```
npm install
```

## Add an entry

1. Open the folder for the section:
   - `src/content/projects` for things you built
   - `src/content/personal` for things you make and enjoy
   - `src/content/taking-in` for books, videos, articles, and anything else that teaches you something

   Not sure which? "Did I enjoy it, or did I learn from it?"
2. Copy `_template.md` in that folder and rename the copy, like `corner-cafe.md`. Use lowercase letters and hyphens: the name becomes part of the web address. Keep the `.md` file directly in the section folder, not in a folder inside it (only its pictures go in a folder, see Photos below). Files whose names start with `_` never show on the site.
3. Fill in the fields between the two `---` lines (the list is below). Change `added` to today's date. The template's values are only examples (the Projects one has Pomodoro Cafe's real web addresses), so replace every one. Delete any line you aren't using: don't leave it blank or with its example value, or the site won't build, even for a draft.
4. **Delete the line `draft: true`** when the entry is ready to be seen. While it is there, the entry is hidden.
5. Write anything longer under the second `---`, or delete the placeholder there. If anything is written there, the entry gets its own page. If it is empty, there is no page. If you add headings there, start them with `##`, since `#` is for the page title.
6. Add a photo, if you want one (next part).
7. Run `npm run photos`.
8. Preview it.

### Photos

Only Personal entries have a photo on the main page. It helps to give each entry with pictures its own folder, beside its text file and with the same name:

```
src/content/personal/corner-cafe.md
src/content/personal/corner-cafe/corner-cafe-latte.jpg
```

The `.md` file itself stays directly in the section folder. Give each photo a different name, even across folders, because credits go by file name.

Then name the picture in the entry:

```
photo: ./corner-cafe/corner-cafe-latte.jpg
photoDescription: An iced matcha latte on a wooden table
```

If there is no photo, delete both lines. (The Personal template has them filled in, and naming a photo that isn't there stops the site from building, even for a draft.)

The photo also appears at the top of the entry's own page. To show it only on the main page, add `photoOnPage: false` under `photoDescription`.

To put more pictures inside a longer write-up, in any section, add a line like this where you want one:

```
![The window seat](./corner-cafe/corner-cafe-window.jpg)
```

- Use JPG, PNG, or WebP. iPhone HEIC photos don't work: export or save them as JPG first.
- Write the ending all lowercase (`.jpg`) or all uppercase (`.JPG`), not mixed (`.Jpg`).
- Leave spaces out of file names.
- Only use pictures you may publish: your own, or ones whose license or maker allows it.
- Each published picture needs a line in `IMAGE-CREDITS.md` with its file name written exactly. "My own photo" is a fine reason. Drafts' pictures can wait until you publish them.
- **Run `npm run photos` before you save to GitHub** (to save there: commit the change and push it, or ask Claude Code to do it). Phone photos often record where they were taken, and anything saved to GitHub stays in its history even after you change it. The command removes the location, turns photos upright, and shrinks ones longer than 2400px on a side. It changes the files in `src/content` themselves, so keep your originals somewhere else. It lists what it changed, or says there was nothing to change.

## Every field

Fields are written as `name: value`.

| Field | Projects | Personal | Taking in | What to write |
| --- | --- | --- | --- | --- |
| `title` | required | required | required | The name shown |
| `note` | required | required | required | The short line on the main page |
| `added` | required | required | required | A date like `2026-12-25`. It sets the order (newest first) and is never shown |
| `draft` | optional | optional | optional | `true` hides the entry. Delete the line, or write `false`, to show it |
| `code` | `code` or `live` | | | A web address for the code, starting `https://` |
| `live` | `code` or `live` | | | A web address for the running project |
| `kind` | | required | required | The small label (choices below) |
| `photo` | | optional | | A picture for the entry, like `./corner-cafe/corner-cafe-latte.jpg` |
| `photoDescription` | | required with `photo` | | What is in the photo, read aloud to people who can't see it |
| `photoOnPage` | | optional | | `false` leaves the photo off the top of the entry's own page |
| `by` | | | optional | Who made it |
| `link` | | | optional | A web address for it, starting `https://` |

Labels for `kind`, spelled exactly like this:

- **Personal:** `made`, `recipe`, `café`, `food`, `favorite`, `fun`
- **Taking in:** `book`, `video`, `article`, `podcast`, `music`, `other`

**Tip:** put quotes around a title that contains a colon, like `title: "Dune: Part Two"`. Quotes also help when a value is only a number (`title: "1984"`) or starts with a symbol. This goes for `note` and the other fields too.

## Preview

```
npm run dev
```

Open the address it prints (usually http://localhost:4321). The page updates as you save. Press Ctrl+C in the terminal to stop.

The preview also shows drafts, marked "Draft". The published site never does.

## Publish

Your site's address is https://t1ffnyw.github.io.

Once the site is online, saving a change to the `main` branch on GitHub updates it by itself. If something required is missing, the update stops with a message saying which file to fix, and the live site stays as it was. A failed update shows in the **Actions** tab of your repository on GitHub.

To check your work yourself at any time:

```
npm run check:launch
npm test
npm run build
```

An update runs these three, in this order, and stops at the first one that fails.

### Check before launch

```
npm run check:launch
```

It lists everything still to do, one line each:

- each of the three sections needs at least two published entries
- no published entry may still contain `[YOU`
- no picture may record a location (drafts' pictures count too, since they are uploaded)
- no HEIC pictures, or other types to be saved as JPG first (such as `.jfif`, `.dng`, or `.bmp`)
- the opening painting and all three flowers must be in `src/assets/art`
- every published picture needs a line in `IMAGE-CREDITS.md`: artwork, photos and write-up pictures in published entries, and pictures in `public`

## Hide an entry

Add this line between its `---` lines:

```
draft: true
```

This hides it from the site, but the file and its photos are still uploaded to GitHub.

## Change your name, description, or links

Edit `src/site.ts`. It holds your name, the greeting, your description, your GitHub and LinkedIn links, and the section names. Change the words between the quote marks. In the section list, change `title` but leave `id` as it is.

## Add artwork

Artwork goes in `src/assets/art`, named for where it appears:

| File name | Where it appears | Aim for |
| --- | --- | --- |
| `hero.jpg` | The opening painting | at least 2000px wide |
| `projects.jpg` | The flower beside Projects | at least 800px wide |
| `personal.jpg` | The flower beside Personal | at least 800px wide |
| `taking-in.jpg` | The flower beside Taking in | at least 800px wide |

The ending can be `.jpg`, `.jpeg`, `.png`, or `.webp` (all lowercase or all uppercase). Keep one file for each name, directly in that folder.

- Only use images you may publish: your own, or ones whose license or maker allows it.
- Add a line to `IMAGE-CREDITS.md` for each one, with the file name written exactly.
- `npm run photos` only looks in `src/content`. If an artwork photo came from your phone, copy it into `src/content/personal`, run `npm run photos`, and move it into `src/assets/art`. Do this before saving it to GitHub.

To try a picture without publishing it, put it in `src/assets/local`. That folder stays on your computer, and the launch check doesn't count it. A file in `src/assets/art` with the same name takes its place.

## If something goes wrong

The message usually names the file. Common ones:

- **`Expected type "date", received "object"`**: the `added:` line is blank. Write a date after it, like `added: 2026-12-25`.
- **`Expected type "string", received "object"`**: a line was left blank, such as `live:` or `by:`. Fill it in or delete it.
- **`Invalid URL`**: a `code`, `live`, or `link` line doesn't hold a web address, often because it still has its example value, like `"[YOU: a link]"`. Put a real address starting `https://`, or delete the line.
- **`Add a "code" or "live" link`**: a project needs at least one of the two.
- **`Add a "photoDescription" for the photo`**: add that line, or remove `photo`.
- **`Could not find requested image`**: the name after `photo:` or inside `![...](...)` must match the file exactly, including capital letters.

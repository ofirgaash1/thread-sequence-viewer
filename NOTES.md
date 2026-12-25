# Notes: what was tried, measured and decided

Read this before changing the viewer, so nothing is tried twice. How the site works is in `README.md`; `docs/` is the
built site, not documentation. Results about the engine or a single run belong in Peel's `docs/experiments.md`.
Add new findings here, including what did not work and why. This repository is public: no local paths or names.

## Which artworks are on the site

15 artworks since 2026-12-25 (`20efbbf`), all 256 pins, one thread per colour, on a white board:

- Up to 10,000 threads ("<picture> 10,000/256"): Vermeer, Mona Lisa, Boreas, Cover, Beatrice Cenci, Nymphe d'eau, Snap.
- No thread limit ("<picture> 256"): the same seven, and Untitled.

The user's rules:

- **White boards only.** The 13 older black-board artworks were deleted.
- **A readable face comes before the score.** Cover 10,000/256 is the run scoring 86.46, not the later one with 86.81,
  because its mouth is clearer. Do not "upgrade" it by score.
- **Untitled 10,000/256 stays off** (78.76): its faces cannot be read. It is a benchmark on the Peel side only.
- **Mona Lisa 10,000/256** is the 94.12 run; the 93.07 one was deleted. Its id still contains `v2`, so that its link
  keeps working.

Deleted files are in the git history.

## Publishing

- **Convert with Peel Studio's own `viewerSequence(sequence, boardColor)`**, not a new converter. It keeps the visible
  threads, their tangent ends and the pin size. Never publish a job's `config.json` or image path: they hold local paths.
- **Thread counts look lower than Peel's.** The site counts visible threads; Peel's result counts winding steps.
  Boreas 256: 135,992 visible of 156,333 steps. This is not data loss.
- **To replace an artwork, keep its id and file name**, so links already sent go on working. The preview is made again
  because previews are cached by the zip's hash.
- **Keep names short.** "François Martin Kavel, Nymphe d'eau 10,000/256" lost its ending in the panel, hence "Nymphe d'eau".
- **Re-running an older picture in Peel Studio needs a larger zoom to match its old framing** (figures from the Peel
  session's records, not measured here). Since 23 November Peel Studio draws the crop at 0.894 of its old size, inside a
  5% frame for the transport threads, so nothing the user framed is cut off. The site's first Mona Lisa, Boreas and
  Vermeer were made before that. Zoom that matches them: Mona Lisa 1.119; Boreas 1.1445 (x 0.008, y 0.869); Vermeer
  1.161 (x -1, y 0.646). Cover, Snap and Untitled use the default. Found by comparing the sources, not by eye.
- **Publishing while the dev server runs (fixed 2026-12-25).** Peel writes the zip, then the manifest. The dev server
  used to react to the zip at once, and could save an older manifest over Peel's, with a name made from the file name and
  no date (three artworks in November). If it read the manifest half-written, it took it for empty and rebuilt every
  entry from the file names, so waiting alone was not enough. Now:
  - `vite.config.ts` handles a new or deleted zip only after `public/sequences/` has been quiet for 2 seconds, and reads
    the manifest from disk then.
  - `scripts/generateSequenceManifest.mjs` stops on a manifest it cannot read, leaving it as it is: the dev server logs
    an error, the build fails. Only a missing manifest starts a new list.
  - Tested with real dev servers on copies of the gallery, old code against new: the manifest written 1 second after the
    zip; a zip dropped by hand (still added, named from its file); a manifest left half-written; a zip deleted and copied
    back (keeps its entry); a zip deleted for good; 40 publishes in a row in Peel's write order (names kept: 2 of 40
    before, with older entries lost too; 40 of 40 now). Not tested with Peel Studio itself.
  - Limit: if the manifest comes more than 2 seconds after the zip, a file-name entry is written first. Peel's own entry
    then replaces it, because the id is the same.

## Board colour

- Peel scores bare board as the board's colour, so a picture made for white is wrong on black, and the reverse. Until
  2026-12-24 the viewer drew no board: the canvas is transparent, and the dark page (`#05070a`) stood in for it.
- Each `sequence.json` now has `boardColor`, `[r, g, b]`, three numbers from 0 to 255. `boardColorOf` checks it, in both
  `src/ThreadSequenceViewer.tsx` and `scripts/buildPreviews.mjs`; change them together.
- **A missing or invalid colour is not guessed.** No board is drawn, the viewer says so, and the build warns with the id.
- The disc is drawn under the threads in WebGL, in the 2D fallback and in the previews. The page around it stays dark.
- Zoomed in, a white board slides under the see-through panel and its light text could not be read. A light board
  (luminance above 115) therefore makes the panel more opaque (`.board-light`); dark boards keep the user's 30% panel.

## Layout and controls

- **The circle must be as large as the window allows**; that is the user's one fixed requirement. The old bar across the
  top was dropped: it ran off the screen, and got worse with every artwork added. Now the controls use the space left
  over: a sidebar in landscape, below the circle in portrait, a drawer in near-square windows, where nothing is left over.
- **Speed slider:** a logarithmic scale was dropped, because its middle was only about 100 threads a second. It is now an
  S-curve around 5,000 (the middle half of the track covers 4,000 to 6,000); the default is 4,500.
- **Background colour picker:** built and tested locally in November (saved per device, with a reset), never committed and
  not on the site. It predates `boardColor` and coloured the whole page.

## Links and previews

- WhatsApp and similar apps do not run JavaScript, so `?seq=<id>` links can never show their own artwork's picture. Each
  artwork has a static share page, `/a/<id>/`, and the address bar shows that link.
- The site's general picture was once the newest artwork. Every old `?seq=` link then showed that one, which looked like
  a wrong link. It is now a collage.
- A share link whose page does not exist yet still opens its artwork; a link to a deleted one opens the first in the gallery.
- Chat apps may keep an old picture for links already sent.

## Building, deploying and deleting

- Pages serves `docs/`, so a push that changed only `src/` used to change nothing live, with a green Action. The "Build
  site" Action now builds the whole site on such pushes.
- A password check in the page would protect nothing on a static site, so deleting uses a GitHub token. A deletion removes
  the file from both `public/` and `docs/`; from `docs/` alone, the next build would bring it back.
- Two deletions in a row failed with 422 "Update is not a fast forward": the browser reused GitHub's cached answer about
  the latest commit, and the Action's own commit could also get in between. Requests now skip the cache and retry up to
  5 times.

## Checking a change

- Compare artworks through the preview script's images. Screenshots of the in-app browser at an emulated size came out
  zoomed and were no use for comparison.
- After a deploy, compare the live files with the local ones and open the changed artworks on the live site.
- **Not checked so far:** how a link really looks inside WhatsApp, and two real deletions in a row from the site (this
  needs the user's token).

## Loose ends

- **Uncommitted November work** is in the local git stash "On feature/3d-view: !!GitHub_Desktop<feature/3d-view>"
  (`stash@{0}` on 2026-12-25): the background colour picker, the `vite.config.ts` publishing fix, and three zips since
  deleted from the site. Take only the files you need from it (`git show stash@{0}:vite.config.ts`); applying it whole
  would bring the deleted zips back. Neither stash is to be dropped without asking the user.
- `.claude/launch.json` (dev server, port 5173) is left out of git on purpose.
- **Ids** are the label as a slug plus the first 6 characters of the Peel job id. The seven artworks published first (on
  2026-12-23) used a hash of the content instead. Labels containing "Mona" join the "Mona Lisa" group by themselves.
- `sequenceOrder` and `sequenceGroups` in `scripts/generateSequenceManifest.mjs` still name deleted artworks; harmless.

## Ideas not started (suggestions, not decided by the user)

- Test on a real phone, especially the artworks with over 120,000 threads.
- Show size, pins, threads and colours per artwork; put the 10,000-thread ones forward as the buildable ones.
- Before showing the site to buyers: a photo of a real board, contact details, checked rights to the source pictures, and
  no delete button for visitors on hover.

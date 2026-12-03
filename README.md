# FX Syndicate — Student Academy Website

A static, dependency-free course portal for FX Syndicate students. It runs on GitHub Pages with plain HTML, CSS and JavaScript. There is no backend, build step, or API key.

## Project structure

```
index.html        Page layout and structure
styles.css        All styling (design tokens at the top of the file)
course-data.js    Course content: modules, lessons, Drive video IDs. The only file most owners edit.
app.js            Application logic: validation, rendering, progress, player
favicon.svg       Brand mark used as the browser tab icon
tests/            Optional automated checks (Node.js + jsdom), see "Testing"
original-backup/  Copies of the files as they were before this upgrade
README.md         This file
```

Keep the script order in `index.html`: `course-data.js` first, then `app.js`. The data file defines `window.COURSE`, which the app reads.

## Run locally

Opening `index.html` directly works for most features. If your browser blocks the video embeds, serve the folder instead:

```bash
python -m http.server 8000
```

Then open `http://localhost:8000`.

## How to add a lesson

Open `course-data.js` and add an object to the `lessons` array of a module:

```js
{
  id: "my-new-lesson",          // required, unique, never reused
  title: "My New Lesson",       // required
  status: "coming-soon",        // optional, see below
  duration: "Upcoming class",   // optional label shown in the list
  description: "What it covers.",
  notes: "Shown in the lesson panel.",        // optional
  practiceTask: "Shown as a practice task."   // optional
}
```

To add a module, add an object to `modules` with `id`, `title`, `subtitle` and a `lessons` array. Modules and lessons appear automatically, and all dashboard counts and progress recalculate from the data. Do not hardcode totals anywhere else.

## How to add a Google Drive recording

1. Open the recording in Google Drive.
2. Click **Share** and set access to **Anyone with the link — Viewer** (or add the specific students).
3. Copy the link, which looks like `https://drive.google.com/file/d/FILE_ID/view?usp=sharing`.
4. Paste **only the FILE_ID** into the lesson's `videoId`:

   ```js
   videoId: "1AbCDefGhijkLMnOP..."
   ```

5. Save and refresh.

For a lesson with several recordings, use `videoOptions` instead:

```js
videoOptions: [
  { label: "Phone Tutorial", videoId: "FILE_ID_1" },
  { label: "PC Tutorial", videoId: "FILE_ID_2" }
]
```

The player uses `https://drive.google.com/file/d/FILE_ID/preview`, and the "Open in Google Drive" button uses the `/view` link.

Invalid IDs (for example, a full URL pasted by mistake) are ignored with a console warning, and the lesson is shown as coming soon.

## How to change a lesson's status

Set the optional `status` field:

| status | Meaning | Shown as |
|---|---|---|
| `"recorded"` | A class with a video | Recorded. Set automatically when a valid `videoId` exists. |
| `"upload-pending"` | Recording not uploaded yet | Upload pending |
| `"coming-soon"` | Not recorded yet (default) | Coming soon |
| `"live"` | Live session, no video | Live session (shows `notes`) |

A lesson counts as **recorded** only if it has a valid video ID. If `status` says `"recorded"` but there is no valid ID, the lesson is shown as coming soon and a warning is logged. Completion can only be marked on recorded lessons.

## How progress works

- Only **recorded lessons** count toward progress. Overall and per-module percentages use that count.
- Progress is saved in the student's browser using `localStorage`, under the key `fxsyndicate.completed.v1`. The last lesson viewed is saved under `fxsyndicate.lastLesson.v1`.
- Progress does **not** sync between devices, browsers or students. Clearing browser data, using a private window, or switching devices resets it.
- **Reset progress** asks for confirmation before clearing anything.
- If browser storage is disabled or full, the page still works and shows a notice that progress will not be kept after leaving the page.
- Saved data is validated on load. Corrupted data, duplicate IDs, and IDs of lessons that no longer exist are ignored.

## Deploy with GitHub Pages

1. Create a GitHub repository and upload the project files to the root (`index.html`, `styles.css`, `app.js`, `course-data.js`, `favicon.svg`, `README.md`). You may leave out `tests/` and `original-backup/`.
2. Go to **Settings → Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**, select `main` and `/ (root)`, then **Save**.
4. Open the URL GitHub shows after a minute or two.

All asset paths are relative, so the site works from a project URL such as `https://username.github.io/repo-name/`.

## Google Drive sharing requirements

- Each recording must be shared so the students can view it. "Anyone with the link — Viewer" works for a simple course. Students who are signed out or do not have access will see a Google access prompt inside the player.
- Anyone with the link can forward it. Do not treat link sharing as secure student-only access.
- If a video does not load, the player shows a help message and the **Open in Google Drive** button. Check that the student is signed in to the account that has access.

## Limitations of a static website

This project is intentionally a static site. It cannot provide:

- student accounts or login
- private or paid access control (anyone with a video link can open it)
- progress that syncs across devices or is visible to the mentor
- an admin dashboard for uploading lessons
- payments or subscriptions

Those features need a backend with authentication and a database, such as Supabase, and a hosting plan that permits commercial use. Do not put private or sensitive recordings in a public repository. Review GitHub's current Pages terms before using it for a paid course.

## Testing

`tests/run-tests.js` checks the built site in a headless DOM (jsdom). It covers rendering counts, the six Drive IDs, the player, completion and undo, persistence across reloads, corrupted and unavailable storage, search, module toggling, reset, and invalid course data. To run it:

```bash
mkdir -p ~/fxs-tests && cd ~/fxs-tests && npm init -y && npm install jsdom@24
cp /path/to/project/tests/run-tests.js . && node run-tests.js
```

Set `DIR` at the top of the script to your project folder if you run it from elsewhere. The tests do not replace testing in real browsers and on real phones.

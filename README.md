# Mark My Words

**A quiet place for your words.**

Mark My Words is a free, open-source Markdown editor for Windows, macOS, the web, iOS and Android, all built from one codebase. It is made so you can *feel* what you write. You get a calm page, real typefaces and highlighting that stays out of the way. It is fast because nothing waits on a server, and it is free for everyone.

[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Contributions welcome](https://img.shields.io/badge/contributions-welcome-brightgreen.svg)](CONTRIBUTING.md)

---

## Objective

Most writing tools either look like a code editor or bury the words under menus. Mark My Words aims for neither. Its goals are:

- **Feel what you write.** The editor looks like a page, not a terminal. It uses proper book and interface typefaces, a paper-like surface, and Markdown marks shown in colour only so they don't shout. Focus mode dims everything except the paragraph you're on.
- **Be fast.** The app opens straight to your words. You don't need an account, and nothing waits on the network. Every keystroke stays on your device, and saving is automatic.
- **Run everywhere.** The same app, with the same look, runs on a phone, a tablet, a browser and a desktop.
- **Be free for everyone.** It is MIT licensed, with no paid tier, ads or tracking. The app makes no network requests.
- **Be open to contribute.** It is built in public, and new ideas, fixes and translations are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md).

## Current state

**Version 1.0.0** is the first public release. The editor, preview, file handling and settings all work. Packaging and distribution are still early.

| Platform | How it runs | Status |
|---|---|---|
| **Web** | `npm run web` | ✅ Works. Notes are kept in the browser's local storage. |
| **Windows** | Electron installer or portable `.exe` | ✅ Works. Notes are plain files on disk. Builds are **unsigned**, so SmartScreen warns on first run. |
| **macOS** | Electron, built on a Mac | 🟡 Build config is ready. It needs a Mac to build and an Apple Developer ID to sign and notarise. |
| **Linux** | — | ⏳ Not packaged yet (planned). |
| **iOS / iPadOS** | Expo Go or a development build | 🟡 Runs from source. Not in the App Store yet. |
| **Android** | Expo Go or a development build | 🟡 Runs from source. Not on Google Play yet. |

**Known limitations in 1.0:**

- **Simulated Assistant.** Summarize, Proofread and the other Assistant replies are rule-based and run locally. No language model is connected yet. Real model connections are planned for 2.0.
- **Storage on mobile and the web.** Notes are kept in app storage, not as files you can open from other apps. Only the desktop app uses plain `.md` files.
- **No sync** between devices yet.
- **Images.** The preview shows `[image: alt text]` instead of the image itself.
- **No tests, linter or CI** yet. Help with these is very welcome.

## Download

Prebuilt desktop apps will be published on the [Releases page](https://github.com/amilacjay/mark-my-words/releases). Until then, build from source as shown below.

## Run it from source

You need [Node.js](https://nodejs.org/) (a current LTS release) and Git.

```bash
git clone https://github.com/amilacjay/mark-my-words.git
cd mark-my-words
npm install

npm run web       # browser
npm run ios       # iOS simulator (needs a Mac) or Expo Go
npm run android   # Android emulator/device or Expo Go
```

### Desktop app (Windows, and macOS when built on a Mac)

The desktop app wraps the web build in Electron (`desktop/`).

```bash
npm install --prefix desktop   # once
npm run desktop                # build the web bundle and open it in Electron
npm run desktop:build          # Windows installer + portable exe → desktop/release/
```

- **Outputs:**
  - `MarkMyWords-Setup-<version>.exe` is an installer. It lets the user choose the folder and creates Start menu and desktop shortcuts.
  - `MarkMyWords-<version>-portable.exe` is a single file that runs without installing.
- **Notes are plain files** in `Documents\Mark My Words\<Project>\[<Folder>\]<note>.md`:
  - The folder is read on launch and whenever the window regains focus, so edits made in other apps show up.
  - Edits are saved a moment after you stop typing.
  - Rename moves the file on disk.
  - Move to Trash sends it to the Recycle Bin, and Undo restores it.
- **Window:**
  - frameless window with the system's minimise, maximise and close buttons
  - ≡ (or Alt) opens the app menu
  - right-click gives spelling suggestions, and right-click on a file gives the file menu
  - Export uses native save dialogs, and PDFs are rendered by Chromium
- **Testing overrides:** `MMW_NOTES_DIR` and `MMW_USER_DATA` point the app at other folders, so tests don't touch your real notes. `MMW_DEV_URL=http://localhost:8081` loads the Expo dev server instead of the bundled build.
- **Unsigned builds** make Windows SmartScreen show "Windows protected your PC" (click *More info → Run anyway*). Sign with a code-signing certificate (`CSC_LINK` / `CSC_KEY_PASSWORD`) to remove the warning.
- **macOS:** run `npm --prefix desktop run dist:mac` on a Mac. It needs an Apple Developer ID to sign and notarise.

## What's in it

- **Three-pane window:**
  - glass sidebar with Pinned, Recents, Projects and folders
  - paper editor
  - inspector with the Assistant and Info tabs
- **Write · Split · Read** modes, live preview, and split-view scroll sync.
- **Editor:**
  - colour-only Markdown highlighting
  - wraps a selection in `* _ \` ( [ " ~`
  - continues lists and tasks on Return
  - smart quotes
  - undo and redo
  - Focus mode, which dims other paragraphs
- **File types:**
  - Markdown
  - plain text
  - JSON (validated and pretty-printed)
  - CSV (sortable table with totals)
- **Command bar.** Search files and commands. Type `#` to jump to a heading.
- **Other windows:** the new-project sheet, Settings (General, Appearance, Editor, Intelligence, Files) and the first-launch Welcome.
- **Assistant.** Summarize, Key points, Proofread (with Fix and Fix all), Make concise, Continue writing and Suggest a title. Replies are simulated locally for now.
- **Share and export:**
  - copy as Markdown or rich text
  - system share sheet
  - export as the source file, HTML or PDF
- **Persistence.** Notes and settings are saved on the device with AsyncStorage (localStorage on the web), or as plain files in the desktop app.

### Responsive layout

| Width | Layout |
|---|---|
| ≥ 1100 px (desktop browsers, landscape tablets) | Sidebar, editor and inspector side by side, like a Mac window |
| 760–1099 px (tablets) | Inline sidebar; the inspector floats over the page |
| < 760 px (phones) | Sidebar and inspector slide over the page. Split stacks vertically. A formatting bar replaces the status bar while you type. |

### Platform notes

- **Fonts.** Newsreader, Inter, IBM Plex Mono, Literata and Atkinson Hyperlegible ship with the app, so pages look the same everywhere. On iOS, the interface and the "SF Pro" option use the system font.
- **Glass blur.** Blur is used on iOS and the web. Android uses a stronger tint instead.
- **Keyboard shortcuts** (⌘ on Apple, Ctrl elsewhere) work on the web and desktop. Touch devices get a formatting bar and long-press menus.
- **Assistant name.** On iOS the Assistant is labelled "Apple Intelligence". Other platforms say "On-device model".

## Roadmap

This is where the project is heading. Each item is open for discussion, so comment on or open an issue if you want to pick one up.

### Next (1.x)

- **Signed releases** for Windows and macOS on GitHub Releases, built automatically.
- **Linux desktop builds** (AppImage and `.deb`).
- **CI** that runs the typecheck and a web build on every pull request.
- **Tests** for the Markdown parser, highlighter and text helpers in `src/lib/`.
- **Linting** with a shared config.
- **Real files on mobile.** Store notes in the Files app on iOS and in a chosen folder on Android, so they aren't locked inside the app.
- **Images in the preview** and in HTML/PDF export.
- **A speed budget.** Measure and keep typing latency and launch time low, even for very long documents.
- **Accessibility pass** for screen readers, keyboard navigation and contrast.
- **Translations** of the interface.

### 2.0

- **A real Assistant.** You'll be able to connect a model you choose: an OpenAI-compatible endpoint, Anthropic, Google, Ollama or LM Studio. The Settings → Intelligence screen already previews this.
  - API keys will be kept in the device's secure storage.
  - You'll choose, per project, which model can read your files.
  - Every reply will show which model it came from.
- **Clear on-device labelling.** The Assistant will only be called "Apple Intelligence" when it actually uses Apple's on-device model.

### Later

- **Sync through folders you already own**, such as iCloud Drive, Dropbox, OneDrive or a Git repository. Mark My Words won't run accounts or servers of its own.
- **Store listings:** the App Store, Google Play, the Microsoft Store and Flathub.
- **Custom editor themes**, and more file types.

## Contributing

Contributions of every size are welcome, from typo fixes to new platforms. Read [CONTRIBUTING.md](CONTRIBUTING.md) to get set up, and see [CHANGELOG.md](CHANGELOG.md) for what changed in each release.

## License

[MIT](LICENSE). Free to use, change and share.

# Changelog

All notable changes to Mark My Words are recorded here.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project uses [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [1.0.0] - 2026-11-29

This is the first public release. Mark My Words is now open source under the MIT License.

### Added

#### Platforms

- **One codebase for every platform:** iOS, iPadOS, Android and the web, built with Expo SDK 58 and React Native.
- **Desktop app for Windows,** built on Electron:
  - an installer (`MarkMyWords-Setup-1.0.0.exe`) and a portable `.exe`
  - a frameless window with native minimise, maximise and close buttons
  - an app menu, opened with ≡ or Alt
  - spelling suggestions on right-click, and a file menu when you right-click a file
  - native save dialogs, and PDF export rendered by Chromium
- **Desktop notes are plain files** in `Documents/Mark My Words`:
  - The folder is re-read when the window regains focus, so changes made in other apps show up.
  - Renaming a note moves the file on disk.
  - Move to Trash sends notes to the Recycle Bin, and Undo restores them.
- **macOS desktop build configuration.** It needs a Mac to build and an Apple Developer ID to sign.
- **Responsive layout:**
  - three panes side by side on wide screens
  - an inline sidebar on tablets
  - slide-over panels and a formatting bar on phones

#### Writing

- **Write, Split and Read modes,** with a live preview and scroll sync in Split view.
- **Colour-only Markdown highlighting,** so syntax marks stay quiet.
- **Typing helpers:**
  - selection wrapping for `* _ \` ( [ " ~`
  - list and task continuation on Return
  - smart quotes
  - spell checking
- **Undo and redo** with a per-note edit history.
- **Focus mode,** which dims every paragraph but the current one, plus typewriter scrolling on the web and desktop.
- **Command bar** for searching files and commands. Type `#` to jump to a heading.
- **Keyboard shortcuts** on the web and desktop (⌘ on Apple devices, Ctrl elsewhere).

#### Files and organisation

- **Sidebar** with Pinned, Recents, Projects and folders.
- **A new-project sheet,** which can optionally add a README to the project.
- **Supported file types:**
  - Markdown
  - plain text
  - JSON, with validation and pretty-printing
  - CSV, shown as a sortable table with totals
- **Share and export:**
  - copy as Markdown or rich text
  - share through the system share sheet
  - export as the source file, HTML or PDF
- **Automatic saving** on the device: AsyncStorage on mobile, localStorage on the web, or plain files in the desktop app.

#### Look and feel

- **Bundled typefaces,** so pages look the same on every device: Newsreader, Inter, IBM Plex Mono, Literata and Atkinson Hyperlegible.
- **Appearance:**
  - light, dark and system themes
  - six accent colours
  - four editor themes: Default, Paper, Night Ink and Contrast
  - three glass levels
- **Settings** with General, Appearance, Editor, Intelligence and Files tabs.
- **A first-launch Welcome screen,** and sample projects to explore.

#### Assistant (preview)

- **Summarize, Key points, Proofread** (with Fix and Fix all), **Make concise, Continue writing** and **Suggest a title**.
- **Simulated replies.** They are rule-based and run entirely on the device, with no network calls. Real model connections are planned for 2.0.

### Known limitations

- The desktop builds are unsigned, so Windows SmartScreen warns on first launch.
- Notes on mobile and the web are kept in app storage, not as files.
- There is no sync between devices.
- Images show as `[image: alt text]` in the preview and in exports.
- There are no automated tests or CI yet.

[Unreleased]: https://github.com/amilacjay/mark-my-words/compare/v1.0.0...HEAD
[1.0.0]: https://github.com/amilacjay/mark-my-words/releases/tag/v1.0.0

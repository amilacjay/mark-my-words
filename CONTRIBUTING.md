# Contributing to Mark My Words

Thanks for wanting to help. Mark My Words is a free, open-source Markdown editor, and it gets better with every report, idea and pull request. You don't need to be an expert to contribute, and small changes are just as welcome as big ones.

## Ways to help

- **Report a bug.** Open an [issue](https://github.com/amilacjay/mark-my-words/issues) that says what you did, what you expected and what happened instead.
- **Suggest an idea.** Open an issue that describes the problem you want solved, not only the feature you have in mind.
- **Try it on your device.** Testing on platforms we don't have is very valuable, for example macOS, Linux, older Android phones and iPads.
- **Improve the docs.** Fix a typo, clarify a step, or add a screenshot.
- **Translate the interface** once translation support lands (see the [Roadmap](README.md#roadmap)).
- **Write code.** Pick an item from the [Roadmap](README.md#roadmap) or an open issue. Issues labelled `good first issue` are a gentle place to start.

If you plan a large change, such as a new platform, a new dependency or a redesign of a screen, open an issue first. That way we can agree on the approach before you spend time on it.

## What we care about

These principles decide most design questions. Please keep them in mind when you propose a change.

1. **Feel what you write.** The page is the product. New UI should be quiet, appear only when it's needed, and never crowd the text.
2. **Fast, always.** Typing must never lag, and no work happens on the network while you write. If a change adds work on every keystroke, measure it.
3. **Local and private.** Notes stay on the device or in files the user owns. No accounts, analytics or tracking, and no network calls without the user's explicit choice.
4. **The same app everywhere.** A feature should work on every platform, or degrade gracefully where it can't. Say in your PR which platforms you tested.
5. **Free for everyone.** No paid tiers and no features that lock people in.
6. **Few dependencies.** Prefer Expo modules and small, well-maintained libraries. Every native dependency makes the app harder to build and run.

## Getting set up

You need [Node.js](https://nodejs.org/) (a current LTS release) and Git. To run on a phone, install the **Expo Go** app. iOS simulators need a Mac with Xcode, and Android emulators need Android Studio.

```bash
git clone https://github.com/amilacjay/mark-my-words.git
cd mark-my-words
npm install

npm run web       # fastest way to start: opens in your browser
npm run ios       # iOS simulator or Expo Go
npm run android   # Android emulator/device or Expo Go
```

For the desktop app:

```bash
npm install --prefix desktop   # once
npm run desktop                # builds the web bundle and opens it in Electron
```

To work on the desktop app with live reload, start the Expo dev server with `npm run web`. Then, in a second terminal, point Electron at it:

```bash
MMW_DEV_URL=http://localhost:8081 npm --prefix desktop start          # macOS, Linux, Git Bash
$env:MMW_DEV_URL="http://localhost:8081"; npm --prefix desktop start  # Windows PowerShell
```

To keep your real notes safe while testing, point `MMW_NOTES_DIR` and `MMW_USER_DATA` at throwaway folders in the same way.

## How the code is organised

```
index.ts               entry point (registers src/App)
src/
  App.tsx              root: fonts, hydration, window layout, overlays, web shortcuts
  store.ts             zustand store (persisted): files, projects, settings, edit history, assistant
  actions.ts           commands for the command bar, share/file/model menus, shortcut list
  theme/               design tokens, fonts, useTheme/useLayout
  lib/                 text helpers, highlighter, Markdown parser + HTML export, assistant rules, platform checks
  components/
    editor/Editor.web.tsx   web: a textarea over a highlight layer
    editor/Editor.tsx       iOS/Android: native TextInput with styled spans
    Sidebar, Main (toolbar/status/format bar), Preview, Inspector, Overlays, Settings, Welcome, pickers, ui
  data/seed.ts         sample projects shown on first launch
desktop/
  main.cjs             Electron main process: app:// scheme, notes as plain files, export, menus
  preload.cjs          the small API the web app can use (window.mmw)
```

Some things worth knowing:

- **Platform files.** `Foo.web.tsx` is used on the web and desktop, and `Foo.tsx` on iOS and Android. When you change one, check whether the other needs the same change.
- **Platform checks** live in `src/lib/platform.ts`. Use `isWeb`, `isIOS`, `isDesktop` and the other flags there instead of checking `Platform.OS` across the codebase.
- **State** lives in one zustand store (`src/store.ts`). Settings and notes are persisted with AsyncStorage, which is localStorage on the web.
- **The desktop bridge.** The web app talks to Electron only through `window.mmw`, which `desktop/preload.cjs` defines. Every file path the page sends goes through `safe()` in `desktop/main.cjs`, which refuses anything outside the notes folder. Keep it that way, and never expose Node APIs to the page.
- **The `ios/` and `android/` folders** are generated by Expo (Continuous Native Generation) and are not committed. Configure native behaviour in `app.json` or a config plugin instead of editing them.
- **Expo changes quickly.** The project is on Expo SDK 58. Check the [versioned Expo docs](https://docs.expo.dev/versions/v58.0.0/) rather than older examples.

## Making a change

1. **Fork** the repository and create a branch from `main`, for example `fix/csv-sort-order` or `feat/linux-build`.
2. **Keep it focused.** One fix or feature per pull request is easier to review and quicker to merge.
3. **Add dependencies with `npx expo install <package>`**, not `npm install`, so versions match the Expo SDK. Explain in the PR why the dependency is needed.
4. **Match the surrounding style.** The code is TypeScript in `strict` mode, kept compact, with comments that explain *why* rather than *what*.
5. **Write UI text in plain language.** Labels should be short and clear, and errors should say what to do next.
6. **Update the docs** if you change behaviour, and add a line under **[Unreleased]** in [CHANGELOG.md](CHANGELOG.md).

### Before you open a pull request

Run these and make sure they pass:

```bash
npx tsc --noEmit     # typecheck
npx expo-doctor      # dependency and config check
```

Then try your change by hand on **the web and at least one other platform** (desktop, iOS or Android), at both a phone width and a desktop width.

### The pull request

- Describe what changed and why, and link the issue it closes (`Closes #123`).
- List the platforms you tested on.
- Add a screenshot or short recording for any visible change.
- Write commit messages in the imperative mood: `Fix CSV totals when a cell is empty`, not `Fixed stuff`.

A maintainer will review it. Expect questions and suggestions; that's a normal part of the process. Once it's approved, it gets merged.

## Reporting bugs

A good bug report includes:

- the platform and version (for example *Windows 11, desktop app 1.0.0* or *Chrome on macOS, web*)
- the steps to reproduce it, starting from a fresh note if possible
- what you expected, and what happened instead
- a screenshot or the text of any error

## Security

If you find a security problem, such as a way for a note or exported file to run code or reach files outside the notes folder, please **don't open a public issue**. Report it privately through GitHub instead: on the repository's **Security** tab, choose **Report a vulnerability**.

## Releasing (maintainers)

1. Set the new version in `package.json`, `app.json` and `desktop/package.json`.
2. In `CHANGELOG.md`, rename **[Unreleased]** to the new version and today's date, then add a fresh, empty **[Unreleased]** section.
3. Commit the change, then tag it, for example `git tag v1.1.0`, and push the tag.
4. Build the desktop apps (`npm run desktop:build`, plus `npm --prefix desktop run dist:mac` on a Mac) and attach them to the GitHub release.

Versions follow [Semantic Versioning](https://semver.org/):

- **major** for breaking changes, such as to how notes are stored
- **minor** for new features
- **patch** for fixes

## Be kind

Everyone here is volunteering their time. Be patient and respectful, assume good intent, and keep feedback about the work, not the person. Harassment or personal attacks aren't welcome and will be removed.

## License

By contributing, you agree that your contributions will be licensed under the project's [MIT License](LICENSE).

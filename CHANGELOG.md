# Changelog

## [5.5.0](https://github.com/jamiephan/HeroesOfTheStorm_StormMapGenerator/compare/v5.4.0...v5.5.0) (2026-12-17)


### Features

* add release-please, XSD XML autocomplete, and UI performance optimizations ([#12](https://github.com/jamiephan/HeroesOfTheStorm_StormMapGenerator/issues/12)) ([d8a5e70](https://github.com/jamiephan/HeroesOfTheStorm_StormMapGenerator/commit/d8a5e705dc8ea253866ff20c88029ca5522ddfd8))
* automate libs.json updates, expand Galaxy types, and add search/filter UI ([#19](https://github.com/jamiephan/HeroesOfTheStorm_StormMapGenerator/issues/19)) ([fbdcfe6](https://github.com/jamiephan/HeroesOfTheStorm_StormMapGenerator/commit/fbdcfe6b5a04a10f6ec2acec4f9cabed388b7c29))
* **gamestrings:** fetch GameStrings in daily update job and add editor autocomplete ([ed7f2a4](https://github.com/jamiephan/HeroesOfTheStorm_StormMapGenerator/commit/ed7f2a43b7d586c6c50a9c2421459fcd7d2405d2))
* **gamestrings:** support all 12 game locales ([2ce4e3c](https://github.com/jamiephan/HeroesOfTheStorm_StormMapGenerator/commit/2ce4e3c8812c33d064f893a27fd3f6b21d27404c))
* **gamestrings:** support multiple values per key in autocomplete and refresh GameStrings ([793fdbb](https://github.com/jamiephan/HeroesOfTheStorm_StormMapGenerator/commit/793fdbb482b8e113f608683b949b253c782f2062))
* **i18n:** add internationalization support with English and Spanish locales ([bd8eeac](https://github.com/jamiephan/HeroesOfTheStorm_StormMapGenerator/commit/bd8eeac4d8c75b13d05eb0a5c224cefe4aa4841d))
* **ui:** add regular footer with changelog pagination, language switcher, game strings badge, and mobile hamburger menu ([a4cdd31](https://github.com/jamiephan/HeroesOfTheStorm_StormMapGenerator/commit/a4cdd310b2521ebc3710aaf17d49ae17efec970e))
* **ui:** display footer version history in a modal popup ([66d7079](https://github.com/jamiephan/HeroesOfTheStorm_StormMapGenerator/commit/66d7079a0e6f968b850594ce0d30b3ab33152d31))
* **ui:** refine layout and components using native Bootswatch Vapor styling ([570da9d](https://github.com/jamiephan/HeroesOfTheStorm_StormMapGenerator/commit/570da9d12b353f8234e2cc3a4010b6e8c9ffd9bd))
* upgrade Google GitHub Actions and update API endpoints for consistency ([251d863](https://github.com/jamiephan/HeroesOfTheStorm_StormMapGenerator/commit/251d863ba742ab21310ec76dd7b0bf1ced4ddc65))


### Bug Fixes

* **a11y:** improve accessibility, semantics, and Lighthouse performance ([5882904](https://github.com/jamiephan/HeroesOfTheStorm_StormMapGenerator/commit/5882904506437cf49a9b4a4818bcf19f01e96bc5))
* **gamestrings:** preserve editor content when switching locales ([6f14d59](https://github.com/jamiephan/HeroesOfTheStorm_StormMapGenerator/commit/6f14d590a58aae8fe2fdbf04f701be1b08556ee1))
* **gamestrings:** reset Monarch tokenizer state on each new line ([b59e804](https://github.com/jamiephan/HeroesOfTheStorm_StormMapGenerator/commit/b59e8042582c720b0332988f9ee362522a395d4c))
* **gamestrings:** validate editor content on blur instead of while typing ([2e0ad84](https://github.com/jamiephan/HeroesOfTheStorm_StormMapGenerator/commit/2e0ad84865ace64628175718e43381eb31205134))
* **gamestrings:** validate syntax, ignore blank lines, and fix copy ([b11f049](https://github.com/jamiephan/HeroesOfTheStorm_StormMapGenerator/commit/b11f049f15750aa272c4d9cdc7868d6d940a2822))
* **i18n:** align locale keys and Trans tags with component usage ([e2603ea](https://github.com/jamiephan/HeroesOfTheStorm_StormMapGenerator/commit/e2603eadae030f9d25757d8be4ac5f05ff8a2f1e))
* stream /api/build responses and compress all MPQ sectors ([#17](https://github.com/jamiephan/HeroesOfTheStorm_StormMapGenerator/issues/17)) ([67f9a15](https://github.com/jamiephan/HeroesOfTheStorm_StormMapGenerator/commit/67f9a15c899a8ce5d4bdff0d320c396800c67533))
* **ui:** improve small mobile viewport layout, wrapping, and touch targets ([42c79c7](https://github.com/jamiephan/HeroesOfTheStorm_StormMapGenerator/commit/42c79c7fd4ad3132e27e1f8e0da6caddc6f03ff8))
* **ui:** remove neon highlight from footer language selector ([30c7a00](https://github.com/jamiephan/HeroesOfTheStorm_StormMapGenerator/commit/30c7a00a839cc270be9dad5248a5ef884b7504b4))

## [5.4.0](https://github.com/jamiephan/HeroesOfTheStorm_StormMapGenerator/compare/v5.3.0...v5.4.0) (2026-12-14)


### Features

* **gamestrings:** fetch GameStrings in daily update job and add editor autocomplete ([ed7f2a4](https://github.com/jamiephan/HeroesOfTheStorm_StormMapGenerator/commit/ed7f2a43b7d586c6c50a9c2421459fcd7d2405d2))
* **gamestrings:** support all 12 game locales ([2ce4e3c](https://github.com/jamiephan/HeroesOfTheStorm_StormMapGenerator/commit/2ce4e3c8812c33d064f893a27fd3f6b21d27404c))
* **gamestrings:** support multiple values per key in autocomplete and refresh GameStrings ([793fdbb](https://github.com/jamiephan/HeroesOfTheStorm_StormMapGenerator/commit/793fdbb482b8e113f608683b949b253c782f2062))
* **i18n:** add internationalization support with English and Spanish locales ([bd8eeac](https://github.com/jamiephan/HeroesOfTheStorm_StormMapGenerator/commit/bd8eeac4d8c75b13d05eb0a5c224cefe4aa4841d))
* **ui:** add regular footer with changelog pagination, language switcher, game strings badge, and mobile hamburger menu ([a4cdd31](https://github.com/jamiephan/HeroesOfTheStorm_StormMapGenerator/commit/a4cdd310b2521ebc3710aaf17d49ae17efec970e))
* **ui:** display footer version history in a modal popup ([66d7079](https://github.com/jamiephan/HeroesOfTheStorm_StormMapGenerator/commit/66d7079a0e6f968b850594ce0d30b3ab33152d31))
* **ui:** refine layout and components using native Bootswatch Vapor styling ([570da9d](https://github.com/jamiephan/HeroesOfTheStorm_StormMapGenerator/commit/570da9d12b353f8234e2cc3a4010b6e8c9ffd9bd))


### Bug Fixes

* **a11y:** improve accessibility, semantics, and Lighthouse performance ([5882904](https://github.com/jamiephan/HeroesOfTheStorm_StormMapGenerator/commit/5882904506437cf49a9b4a4818bcf19f01e96bc5))
* **gamestrings:** preserve editor content when switching locales ([6f14d59](https://github.com/jamiephan/HeroesOfTheStorm_StormMapGenerator/commit/6f14d590a58aae8fe2fdbf04f701be1b08556ee1))
* **gamestrings:** reset Monarch tokenizer state on each new line ([b59e804](https://github.com/jamiephan/HeroesOfTheStorm_StormMapGenerator/commit/b59e8042582c720b0332988f9ee362522a395d4c))
* **gamestrings:** validate editor content on blur instead of while typing ([2e0ad84](https://github.com/jamiephan/HeroesOfTheStorm_StormMapGenerator/commit/2e0ad84865ace64628175718e43381eb31205134))
* **gamestrings:** validate syntax, ignore blank lines, and fix copy ([b11f049](https://github.com/jamiephan/HeroesOfTheStorm_StormMapGenerator/commit/b11f049f15750aa272c4d9cdc7868d6d940a2822))
* **i18n:** align locale keys and Trans tags with component usage ([e2603ea](https://github.com/jamiephan/HeroesOfTheStorm_StormMapGenerator/commit/e2603eadae030f9d25757d8be4ac5f05ff8a2f1e))
* **ui:** improve small mobile viewport layout, wrapping, and touch targets ([42c79c7](https://github.com/jamiephan/HeroesOfTheStorm_StormMapGenerator/commit/42c79c7fd4ad3132e27e1f8e0da6caddc6f03ff8))
* **ui:** remove neon highlight from footer language selector ([30c7a00](https://github.com/jamiephan/HeroesOfTheStorm_StormMapGenerator/commit/30c7a00a839cc270be9dad5248a5ef884b7504b4))

## [5.3.0](https://github.com/jamiephan/HeroesOfTheStorm_StormMapGenerator/compare/v5.2.1...v5.3.0) (2026-12-13)


### Features

* automate libs.json updates, expand Galaxy types, and add search/filter UI ([#19](https://github.com/jamiephan/HeroesOfTheStorm_StormMapGenerator/issues/19)) ([fbdcfe6](https://github.com/jamiephan/HeroesOfTheStorm_StormMapGenerator/commit/fbdcfe6b5a04a10f6ec2acec4f9cabed388b7c29))

## [5.2.1](https://github.com/jamiephan/HeroesOfTheStorm_StormMapGenerator/compare/v5.2.0...v5.2.1) (2026-12-13)


### Bug Fixes

* stream /api/build responses and compress all MPQ sectors ([#17](https://github.com/jamiephan/HeroesOfTheStorm_StormMapGenerator/issues/17)) ([67f9a15](https://github.com/jamiephan/HeroesOfTheStorm_StormMapGenerator/commit/67f9a15c899a8ce5d4bdff0d320c396800c67533))

## [5.2.0](https://github.com/jamiephan/HeroesOfTheStorm_StormMapGenerator/compare/v5.1.0...v5.2.0) (2026-12-13)


### Features

* upgrade Google GitHub Actions and update API endpoints for consistency ([251d863](https://github.com/jamiephan/HeroesOfTheStorm_StormMapGenerator/commit/251d863ba742ab21310ec76dd7b0bf1ced4ddc65))

## [5.1.0](https://github.com/jamiephan/HeroesOfTheStorm_StormMapGenerator/compare/v5.0.0...v5.1.0) (2026-12-13)


### Features

* add release-please, XSD XML autocomplete, and UI performance optimizations ([#12](https://github.com/jamiephan/HeroesOfTheStorm_StormMapGenerator/issues/12)) ([d8a5e70](https://github.com/jamiephan/HeroesOfTheStorm_StormMapGenerator/commit/d8a5e705dc8ea253866ff20c88029ca5522ddfd8))

## 5.0.0

- Migrated project to Vite+ and TypeScript 7
- Replaced Wine / `MPQEditor.exe` with native `@jamiephan/stormlib`

## 4.0.0

- BREAKING: Changed site domain to [https://stormmap.jamiephan.net](https://stormmap.jamiephan.net)
- Change backend host from Heroku to Google Cloud

## 3.0.0

- Added the ability to append Game String in `GameStrings.txt` (`enUS` locale only)!
- Added the ability to tweak `string` type variables in Advanced Options!
- Clean up React code space using Context API instead of prop drilling (Except Advanced Options)
- Dramatically increased page load by fetching map data in parallel, rather than sequential
- Prompts (e.g dialog to enter file name) will now auto focus on text field and allow Enter key to submit
- Fix the "Download" again incorrect text label
- Updated "Loading Map Data..." button label
- Fixed Close button in file editor not working while in `INSTALLER` mode

## 2.1.1

- Updated some text labels if on `INSTALLER` mode
- Added a "Download / Install Again" button after successfully generated
- Now removed the Blob URL once generated to save memory.

## 2.1.0

- Added Compatibility Mode (`INSTALLER` mode) for Try Mode 2.0 Installer!
- Check it out at: [https://github.com/jamiephan/HeroesOfTheStorm_TryMode2.0Installer](https://github.com/jamiephan/HeroesOfTheStorm_TryMode2.0Installer)
- Navbar is now fixed on the screen and slightly larger
- Added a custom purple scrollbar to match the theme
- Now will change the title if in `INSTALLER` mode

## 2.0.2

- Updated All dialogs (alert/prompt/confirm) to use modal instead of browser's native dialog
- This allows to be run in Electron Application (native prompt were disabled in Electron)

## 2.0.1

- Allows the app to be run on Windows
- Removed hard coded path to be run on not just only `/app`

## 2.0.0

- Added the ability to include `stormmod` files!
- `stormmod` files are listed from [jamiephan/s2ma](https://github.com/jamiephan/HeroesOfTheStorm_S2MA/tree/main/mods)

## 1.10.1

- Setup CI for automated deployment
- Auto push to changes to [https://stormmap.jamiephan.net/](https://stormmap.jamiephan.net)
- Setup [jamiephan/stormmap](https://hub.docker.com/repository/docker/jamiephan/stormmap) Docker image
- Auto push to changes to [jamiephan/stormmap](https://hub.docker.com/repository/docker/jamiephan/stormmap) image

## 1.10

- Removed Redis for easier setup and deployment

## 1.9

- Added the ability to tweak `fixed (decimal)` type variables in Advanced Options
- Updated Advanced Option's description box
- Minor UI update on Advanced Option Page

## 1.8

- Increased Advanced Option performance by rewriting the page logic
- Wrapped Top Level libraries in Advanced Option into a drop down menu
- Added path to show top libraries separation
- Minor UI update

## 1.7

- The site now uses Dark Mode 🌑!
- Fixed Page flickering when switching between tabs with scrollbar present

## 1.6

- Added the ability to tweak `Integer` type variables in Advanced Options
- Updated Backend validation and functionality to handle this change
- Description Box in Advanced Option will now be remembered when you close it
- Minor UI Update to Advanced Options Menu

## 1.5.1

- Reuse an empty MPQ file instead of creating a new one for each request. Result in build time `~3-6` seconds faster.

## 1.5

- Separated sections into tabs: General, XML Files and Advanced Options
- Added Advanced Options to tweak each variables in game (currently only `Boolean` values)
- Debug option have been removed. Enable `libCore_gv_dEBUGDebuggingEnabled` for the same result in Advanced Options.

## 1.4

- Server Side: Implemented API caching. Fetching map list and AI compositions should see a significant improvement
- Server Side: Implemented Map caching and updated map generation logic, map build time should now `~50%` faster.
- [Now open source!](https://github.com/jamiephan/HeroesOfTheStorm_StormMapGenerator)

## 1.3.1

- Updated some icons

## 1.3

- Added Changelog
- Now disables the generate button before map templates were loaded, preventing the `Invalid Map` error
- All settings (not just xml files) will now use `LocalStorage`, which persists after F5 refresh
- Now will check if the XML file name contains non-ASCII text
- Updated various text description

## 1.2

- Overhauled frontend architecture, allowing reusing components in prepare for `galaxy` files
- Added hover tooltip on all the buttons in the XML files area
- Added the ability to change the xml files name
- Removed the action button text from the file list to reduce visual clutter
- Minor UI improvements

## 1.1

- Now patches the `DocumentHeader` binary to show map name during loading screen
- Allowing enable debug mode
- Allow adding custom welcome message on the Debug Area when map launched
- Added XML syntax validation functionality
- Added XML examples for beginner modders
- Minor UI improvements
- All XML files now saves on `LocalStorage`, which persists after F5 refresh

## 1.0

- Initial app publish

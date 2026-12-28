# Design

## Context

See proposal.md for the reasons. The approved mockup is `design/images/dark-blue.png`.

Most screens already share `Screen`, `Page`, `GlassCard` and the parts in `controls.tsx`, so most of the new look comes from changing those. About 20 colors are written directly in components instead of `tailwind.config.js`. `expo-linear-gradient` and `react-native-svg` are already installed. Screen tests find parts by their visible or spoken names.

## Goals / Non-Goals

**Goals:**
- Match the mockup closely while keeping text readable and scrolling smooth on the owner's phone.
- Keep the app working after every task group, so it can be tried at any point.

**Non-Goals:**
- Changing anything in `mobile/src/ledger`, except adding a read-only function if a screen needs one.
- Adding animation packages or real blur.

## Decisions

### Colors
All colors go in one file that both `tailwind.config.js` and the components read, because gradients and icons cannot use NativeWind classes. A test checks each text and background pair for 4.5 to 1.

| Use | Color |
| --- | --- |
| Background | `#273044` to `#1D2432` |
| Panel | `#323D54` to `#262F42`, edge `#43506A` |
| Sunken field | `#192030`, edge `#303B50` |
| Text, quiet text | `#F3F6FB`, `#AEB9CB` |
| Main button | `#1B6FC2` to `#4E4AF2` with `#FFFFFF` text, light top edge `#6FD6F7` |
| Slanted shape | `#36AEEB`, `#2F7BEA`, `#4A49EE` |
| Links and income | `#5CC8F5` |
| Error | `#FF8A7A` |
| Bills, Food, Fare, Other | `#35D0BE`, `#FFA654`, `#93D95F`, `#A79BFF` |

The six colors for own labels get brighter versions that pass the same test at 3 to 1 as shapes and 4.5 to 1 as letters. The picture's light cyan button was not used because white text on it only reaches 2.0 to 1.

### Slanted shape
Drawn with SVG behind Home and the details of a payday or label only. White text does not go on its light cyan part (2.5 to 1 or less), so the title on the details screen must stay on the dark side. The mockup lets the title touch the shape, and the app will correct that by moving the shape to the right.

### Glass and shadows
Panels are gradients with a thin light edge. There is no blur, and shadows are used only on buttons and the menu bar, not on list rows. This continues the earlier choice for smooth scrolling on Android.

### Icons
One `Icon` component holds all SVG paths, including those now in `tab-bar.tsx`. The four built-in expense labels have their own icons. An own label shows its first letter in its color, so the database and backups do not change.

### History list
`SectionList` with one row per entry replaces a `FlatList` with one box per day, so a day with many entries is not drawn all at once. `listHistory` stays the same.

### Filter panel
React Native's own `Modal`, which already handles the phone's back button. A bottom sheet package would add a dependency for little gain. Choices apply right away, as they do now, and Show entries closes the panel. All dates, Today, This week and This month stay above the list. Any other active filter appears beside them by name and can be tapped to remove it.

### Pinned Save
`Page` gets an optional footer outside the scrolling part. It is used by the entry form and the question box, and sits above the phone's navigation area and keyboard. On short screens the form scrolls behind it.

### Note in the entry form
Note is a row like Date. Tapping it opens the text field in place. The amount keypad stays the app's own.

### Navigation
The menu button on Home opens the existing `/manage` screen, which gets a Backup and restore row. The two buttons at the bottom of Home are removed. Back and Cancel become an icon button that is still announced as Back or Cancel. The menu bar is attached to the bottom, with Add as a round button in a different color, so it does not look like a selected tab.

### Ask
The question moves to the footer and appears above its answer after it is sent. A new question replaces the last one, as now. Cancel, removing the model and all messages stay.

### System parts
The status bar icons become light. The calendar and confirmation messages match because the app asks Android for dark mode when it starts. The `userInterfaceStyle` setting also becomes `dark`, but on Android it does nothing without another package. The font stays Onest. It has no ₱ sign, so Android draws that sign with its own font, as it does now.

## Risks / Trade-offs

- [Gradients slow down long lists] → Rows have no gradient. Scroll a long History on the owner's phone before finishing.
- [Changing shared parts breaks screens not yet redesigned] → Change colors and shared parts first, check every screen, then change layouts one screen at a time.
- [Tests are loosened to fit new layouts] → Keep checking the same amounts and results. Change only how a test gets to them.
- [A light flash when the app opens] → Check on the phone. A small build plugin, `mobile/plugins/launch-screen.js`, gives the launch screen the app's dark color.
- [The keyboard covers the note or question] → Check both on the emulator and the phone.
- [The owner misses the old look] → The 1.2.0 APK stays in `builds/`, and the old design stays in Git.

## Migration Plan

Build 1.3.0 with `versionCode` 7 and the same signing key, then install it over 1.2.0. No records are converted. Android refuses to install an older version over a newer one, so going back means building the old design with a higher `versionCode`. Make a backup first.

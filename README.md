<div align="center">

<img src="assets/images/icon.png" width="96" alt="Hishab Rakho icon">

# Hishab Rakho · হিসাব রাখো

**Your money, written down.** A free money notebook for Android, in English and Bangla.
Works without internet, keeps your records encrypted on your phone, and has no ads.

[<img src="docs/images/download.svg" width="280" alt="Download for Android">](https://github.com/souwmo04/Hishab_Rakho/releases/latest/download/hishab-rakho.apk)

[All versions](https://github.com/souwmo04/Hishab_Rakho/releases) · [Privacy policy](docs/PRIVACY.md) · [MIT licence](LICENSE)

[<img src="docs/images/video.webp" width="300" alt="Moving preview of the Hishab Rakho video">](https://cdn.jsdelivr.net/gh/souwmo04/Hishab_Rakho@main/docs/video/hishab-rakho.mp4)

**[▶ Watch the 1-minute video with sound](https://cdn.jsdelivr.net/gh/souwmo04/Hishab_Rakho@main/docs/video/hishab-rakho.mp4)**

</div>

| Opening scene | Home | Guide |
| :---: | :---: | :---: |
| <img src="docs/images/opening.png" width="230" alt="Opening scene: a taka coin as the sun over a river"> | <img src="docs/images/home.png" width="230" alt="Home: a greeting, today's spending and this week's bars"> | <img src="docs/images/guide.png" width="230" alt="Guide: Poisha the coin points at the add button"> |
| **Insights** | **Wallets** | **বাংলা, dark theme** |
| <img src="docs/images/insights.png" width="230" alt="Insights: spending by category and by day"> | <img src="docs/images/money.png" width="230" alt="Money: wallets with their balances"> | <img src="docs/images/bangla.png" width="230" alt="Home in Bangla with the dark theme"> |

The records in these pictures and the video are made up.

## Install

1. On your phone, press **Download for Android** above and open the file.
2. If Android asks, allow installing from your browser or file app.
3. Already have the app? Install over it. Your records stay.

Needs Android 7 or newer.

## What it does

- **Write a cost in seconds.** Type an amount and save. Category, wallet, date and note are optional.
- **See today first.** Home greets you by name and counts up what you spent today, then this week and this month.
- **Know where your money is.** Cash, bKash, Nagad, Rocket, bank and card, with transfers between them.
- **Remember who owes whom.** Money lent and borrowed, with part payments and due dates.
- **Stay inside a limit.** Daily, weekly or monthly budgets that warn you before you pass them.
- **Get it all back.** Sign in with Google and your records return after deleting the app or changing phones.

---

## Run it

You need Node 22+, a JDK (17 or newer) and the Android SDK. Expo Go cannot run this app because the database uses SQLCipher.

```sh
npm install
npm run android      # builds, installs and starts the app on a phone or emulator
```

Checks:

```sh
npm test             # database, money, dates, backup and translation tests
npm run typecheck
npm run lint
```

`android/` is generated from `app.json` and `plugins/`. Do not edit it: run `npx expo prebuild -p android --clean` after changing native config.

## Build an APK

On your own computer:

```sh
npx expo prebuild -p android
cd android
./gradlew assembleRelease -PreactNativeArchitectures=armeabi-v7a,arm64-v8a
```

The file is `android/app/build/outputs/apk/release/app-release.apk`. Copy it to a phone, open it, and allow installing from that source when Android asks.

**Signing.** The build is signed with the key described in `keystore.properties` at the project root. Without that file it falls back to the debug key, which is fine for trying the app but not for releasing it.

```properties
storeFile=release/hishab-rakho.jks
storePassword=…
keyAlias=…
keyPassword=…
```

Both files are ignored by git. Keep a copy of them somewhere safe: Android only accepts an update signed with the same key, so if they are lost, users must uninstall (and lose their data) to get a new version.

In the cloud with an Expo account: `npx eas-cli@latest build -p android --profile apk`.

## Features

- **Fast entry.** The amount is enough. Category, wallet, date, description and note are optional. Quick-add shortcuts can prefill a usual amount.
- **Home.** Today's spending first, then week or month, available balance, income and spending, budgets, wallets and recent entries.
- **Wallets.** Cash, bKash, Nagad, Rocket, bank, card or your own, with starting balances, archiving, and transfers that never count as income or spending.
- **Lent and borrowed.** Partial repayments, settle in full, expected dates, overdue status, and a choice of whether a wallet is affected.
- **Categories.** Create, edit, reorder, recolour, set shortcuts and usual amounts. Deleting one keeps its entries as uncategorized.
- **Insights.** Week, month, year or custom range; average per day; comparison with the same stretch of the previous period; category breakdown; six-month income and spending; a calendar that opens any day.
- **Budgets.** Daily, weekly or monthly, for everything or one category, with a warning near and over the limit.
- **Activity.** Search and filters, editing, swipe to delete with undo.
- **Privacy.** Encrypted database, PIN lock with fingerprint or face, hidden amounts.
- **Opening scene.** A taka coin becomes the sun over a river. Sky, weather and traveller change with the hour, the season and every open; one touch skips it.
- **First-open guide.** Poisha, a small coin, points at the real buttons while you add, change and remove an entry. Other screens show one short tip, once.
- **Account.** Continue with Google: records save by themselves to a private folder in the user's own Google Drive and come back after a reinstall. Switching accounts keeps each person's records apart.
- **Backup.** Password-encrypted backup file, restore with a preview, and CSV export.
- English and Bangla, Latin or Bangla digits, light and dark themes, reduced-motion and screen-reader support.

## How it is put together

```text
src/
  app/            Routes only (Expo Router); each file re-exports a screen
  features/       Screens and their parts, by area
  components/     Shared UI: ui/ (basics), charts/, keypad, calendar, pickers
  database/       Migrations, repositories (all SQL), backup merge
  services/       App lock, haptics, entry saving, backup files, Drive
  store/          Zustand: settings, data version, account, toasts
  hooks/          useQuery, useI18n, useTheme, useCatalog, useToday
  i18n/           English and Bangla messages and dates
  utils/          Money (integer poisha), dates, ids
  theme/          Design tokens
modules/pbkdf2/   Small Kotlin module that turns a backup password into a key quickly
plugins/          Expo config plugin: Windows build paths and release signing
tests/            Run against real SQLite through node:sqlite
docs/             Design notes, Google sign-in setup
```

| Decision | Why |
| --- | --- |
| SQLite as the only source of truth | Works offline, survives restarts, and can add up years of entries. |
| Amounts as whole poisha | Decimals such as 0.1 + 0.2 cannot be stored exactly, so they never touch money. |
| Balances calculated, never stored | A wallet's balance is the sum of the `ledger` view. Editing or deleting anything cannot leave it wrong. |
| Rules in the database itself | Foreign keys, checks and triggers stop bad records, such as repaying more than is owed, whatever the UI does. |
| Date saved beside the timestamp | An entry stays on the day it was written when the phone changes timezone. |
| SQL behind a small `Db` interface | The same repositories run on the phone and in tests. |
| Random ids | Restoring a backup can match records exactly, so nothing is duplicated. |

## Database

| Table | Holds |
| --- | --- |
| `wallets` | Name, type, starting balance, order, archived flag |
| `categories` | Expense or income, icon, colour, shortcut flag, usual amount, order |
| `transactions` | Income and expenses; category is optional |
| `wallet_transfers` | Money moved between two different wallets |
| `debts` | Lent or borrowed: person, amount, optional wallet, expected date |
| `repayments` | Payments against a debt; a trigger rejects paying more than is owed |
| `budgets` | Limit per period, overall or for one category |
| `settings`, `backup_log` | Preferences; when backups were made |

Two views sit on top: `ledger` (every change to a wallet) and `activity` (everything that happened, for the history list). The full schema is in [`src/database/migrations.ts`](src/database/migrations.ts). Migrations are append-only and each runs in one transaction.

## Known limits

- **Without signing in or making a backup file, a lost phone or an uninstall loses the records.**
- If you build the app under your own name or key, Google sign-in must be registered for it first. See [docs/GOOGLE_SIGN_IN.md](docs/GOOGLE_SIGN_IN.md).
- One account on two phones is not a live sync: saving pauses until the user combines the records.
- Not built yet: recurring entries, bill reminders, savings goals, split bills, receipt photos and PDF reports.
- One currency (taka).
- A forgotten PIN cannot be recovered. Clearing the app's data removes the lock and the records with it.
- iOS has not been built or tested.
- Mostly tested on an Android 17 emulator. Installing and signing in with Google also work on a real phone. Fingerprint unlock and saving to other cloud apps have not been tested.

Design notes are in [docs/DESIGN.md](docs/DESIGN.md).

## Licence

[MIT](LICENSE)

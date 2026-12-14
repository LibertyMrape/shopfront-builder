# ShopFrontier mobile apps

This folder publishes the ShopFrontier website as an Android app (Google Play) and an iOS app (App Store) using [Capacitor](https://capacitorjs.com). The app opens the live site (`APP_URL` in `capacitor.config.ts`), so every web deploy reaches the apps without a new store release. `www/offline.html` is shown when the phone has no connection.

| | |
|---|---|
| App name | ShopFrontier |
| App ID / bundle ID | `app.shopfrontier` (permanent once uploaded; change `APP_ID` before the first upload if you want another) |
| Live site | `https://shopfront-builder.vercel.app` |
| Android | min SDK 26, target SDK 37 (Play requires 36+ for new apps) |
| iOS | Swift Package Manager, no CocoaPods |

## Build

The **Mobile apps** GitHub Actions workflow builds both apps on every change under `mobile/`, or on demand from the Actions tab (**Run workflow**, with the version name).

- **Android:** a release bundle (`.aab`) for Play and a debug `.apk` to install on a phone for testing. Download them from the run's **Artifacts**.
- **iOS:** a simulator build that proves the project compiles. A signed build for the App Store needs an Apple Developer account (see below).

Locally (Node 24+, Android Studio and/or Xcode):

```bash
cd mobile
npm ci
npx cap sync
npx cap open android   # or: npx cap open ios
```

## Signing

**Android.** Create an upload keystore once and keep a backup somewhere safe; Play needs the same key for every update.

```bash
keytool -genkeypair -v -keystore upload.jks -alias upload -keyalg RSA -keysize 2048 -validity 10000
base64 -w0 upload.jks   # paste the output into the ANDROID_KEYSTORE_BASE64 secret
```

Then add these repository secrets: `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS` (`upload`), `ANDROID_KEY_PASSWORD`. The next workflow run produces a signed `.aab`. Turn on Play App Signing when you create the app in Play Console.

**iOS.** Join the Apple Developer Program, then either open `ios/App/App.xcodeproj` in Xcode on a Mac, set your team under *Signing & Capabilities* and use *Product → Archive → Distribute*, or connect the repo to Xcode Cloud. Version and build numbers come from `MARKETING_VERSION` and `CURRENT_PROJECT_VERSION`.

## Icons and splash

Source images are in `resources/` (`icon.png` 1024×1024, `splash.png`, `splash-dark.png`), made from `../assets/app-icon.svg` by `node ../scripts/make-icons.mjs`. Regenerate the native sizes with:

```bash
npx @capacitor/assets generate --iconBackgroundColor '#4f46e5' --splashBackgroundColor '#ffffff'
```

## Store checklist

- **Accounts:** Google Play Console (one-time fee) and Apple Developer Program (yearly fee).
- **Google Play testing rule:** personal developer accounts created after 13 November 2023 must run a closed test with at least 12 testers opted in for 14 days in a row before production access.
- **Listing:** app name, short and full description, screenshots (phone), feature graphic (Play), privacy policy URL (`/privacy`), support URL (`/support`), and a support email (set `SUPPORT_EMAIL` on the website).
- **Data safety (Play) and App Privacy (Apple):** the app collects owner name, email and shop details, and customer name, phone, address and order details, to run orders. No ads, no tracking, no data sold. Data is encrypted in transit. Users can delete their account in the app.
- **Review sign-in:** give reviewers a test owner account with a published shop.
- **Apple guideline 4.2 (minimum functionality):** Apple may reject apps that only show a website. The app has native splash, status bar, offline screen and an account area; adding native features such as push notifications for new orders strengthens the case.

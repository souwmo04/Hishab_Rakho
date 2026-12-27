# Turning on Google sign-in

The app is ready for sign-in, but Google only accepts it once the app's owner registers it. This is free, takes about ten minutes, and needs no change to the code or the APK.

1. Open the [Google Cloud console](https://console.cloud.google.com/), sign in and create a project, for example "Hishab Rakho".
2. In **APIs & Services → Library**, find **Google Drive API** and press **Enable**.
3. Open **Google Auth Platform** and press **Get started**. Enter the app name and your email, and choose **External** as the audience.
4. In **Data access**, add the scope `https://www.googleapis.com/auth/drive.appdata`. Google lists it as [non-sensitive](https://developers.google.com/workspace/drive/api/guides/api-specific-auth).
5. In **Clients**, create a client of type **Android**:
   - Package name: `com.hishabrakho.app`
   - SHA-1: `20:4C:00:E0:6E:69:5B:7A:DE:94:08:47:BC:CF:7F:82:EE:E7:7F:4A`
6. In **Branding**, fill in these links and save. The publish button stays grey without them:
   - Home page: `https://github.com/souwmo04/Hishab_Rakho`
   - Privacy policy: `https://github.com/souwmo04/Hishab_Rakho/blob/main/docs/PRIVACY.md`
   - Authorized domain: `github.com`
7. In **Audience**, press **Publish app**. Do not skip this: while a project is in "Testing", only listed test users can sign in, and [access ends after 7 days](https://developers.google.com/identity/protocols/oauth2).

Wait a few minutes, then use **Continue with Google** in the app.

The SHA-1 belongs to `release/hishab-rakho.jks`. An APK signed with another key, such as a debug build, or one that Google Play signs for you, needs its own Android client with that key's SHA-1.

## What it does

- Signing in the first time also creates the link, so there is no separate sign-up.
- Records are saved into a hidden folder of the user's own Google Drive. The app can see nothing else there, and there is no Hishab Rakho server.
- The account copy has no password of its own, so that signing in is all it takes to get it back. The user's Google sign-in protects it. The file backup can still be locked with a password.
- It saves about 15 seconds after the last change and when the app is left. Without internet it tries again later. The last five copies are kept.
- After a reinstall, signing in on the welcome screen brings everything back.
- An installation never saves over a copy it has not taken in first, so a new, empty app cannot replace old records. This also means two phones on one account are not merged by themselves: saving pauses and the user is asked to check.

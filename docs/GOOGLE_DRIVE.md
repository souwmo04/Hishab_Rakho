# Turning on Google Drive backup

The code is in place but switched off, because Google sign-in only works after the app's owner registers it. It has not been tested against a real Google account. The file backup in **Settings → Backup and export** needs none of this: its share sheet can already save to Drive if the Drive app is installed.

1. In the [Google Cloud console](https://console.cloud.google.com/), create a project and enable the **Google Drive API**.
2. Set up the OAuth consent screen. Add the scope `https://www.googleapis.com/auth/drive.appdata`, and add your own account as a test user.
3. Create an OAuth client of type **Android**:
   - Package name: `com.hishabrakho.app`
   - SHA-1 of the key that signs your APK:

     ```sh
     keytool -list -v -keystore release/hishab-rakho.jks -alias <keyAlias from keystore.properties>
     ```

   A debug build is signed with a different key and needs its own Android client.
4. In `app.json`, set `extra.googleDriveBackup` to `true` and rebuild the app.

No client ID or secret goes into the code: Google matches the package name and certificate.

## What it does

- Uploads the same encrypted envelope that the file backup makes, into Drive's hidden app-data folder. The app cannot see any other file.
- Uploads the new copy fully before it removes old ones, and keeps the last three.
- Restoring shows a preview and merges by record id, so nothing is duplicated and nothing on the phone is replaced without being chosen.

It runs only when you tap it. There is no background sync.

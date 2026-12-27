const { withAppBuildGradle, withProjectBuildGradle } = require('expo/config-plugins');

/** Inserts text once, right after an anchor, and fails loudly if a template change moved the anchor. */
function insertAfter(source, anchor, text) {
  if (source.includes(text)) return source;
  if (!source.includes(anchor)) throw new Error(`with-android-build: anchor not found: ${anchor}`);
  return source.replace(anchor, `${anchor}\n${text}`);
}

/** The same path limit for libraries that compile their own C++, such as Reanimated. */
const withShortLibraryPaths = (config) =>
  withProjectBuildGradle(config, (mod) => {
    const block = `
subprojects { library ->
    library.plugins.withId('com.android.library') {
        library.android {
            externalNativeBuild { cmake { buildStagingDirectory new File(rootDir, "cx/\${library.name}") } }
            defaultConfig { externalNativeBuild { cmake { arguments "-DCMAKE_OBJECT_PATH_MAX=248" } } }
        }
    }
}
`;
    if (!mod.modResults.contents.includes(block)) mod.modResults.contents += block;
    return mod;
  });

/**
 * 1. Windows rejects paths over 260 characters. CMake replaces long object folders with a hash when
 *    given a limit, but only if the hash itself fits, so the build folder is kept short as well.
 * 2. Release builds are signed with the key described in /keystore.properties (never committed).
 *    Without that file they fall back to the debug key, so a fresh clone still builds.
 */
const withReleaseSigning = (config) =>
  withAppBuildGradle(config, (mod) => {
    let gradle = mod.modResults.contents;
    gradle = insertAfter(
      gradle,
      'defaultConfig {',
      `        externalNativeBuild { cmake { arguments "-DCMAKE_OBJECT_PATH_MAX=248" } }`,
    );
    gradle = insertAfter(
      gradle,
      'android {',
      `    externalNativeBuild { cmake { buildStagingDirectory file('../cx') } }`,
    );
    gradle = insertAfter(
      gradle,
      'signingConfigs {',
      `        upload {
            def keyFile = file('../../keystore.properties')
            if (keyFile.exists()) {
                def props = new Properties()
                keyFile.withInputStream { props.load(it) }
                storeFile file('../../' + props['storeFile'])
                storePassword props['storePassword']
                keyAlias props['keyAlias']
                keyPassword props['keyPassword']
            }
        }`,
    );
    const marker = 'Caution! In production, you need to generate your own keystore file.';
    const at = gradle.indexOf(marker);
    if (at === -1) throw new Error('with-android-build: release block not found');
    gradle =
      gradle.slice(0, at) +
      gradle
        .slice(at)
        .replace('signingConfig signingConfigs.debug', `signingConfig file('../../keystore.properties').exists() ? signingConfigs.upload : signingConfigs.debug`);
    mod.modResults.contents = gradle;
    return mod;
  });

module.exports = (config) => withShortLibraryPaths(withReleaseSigning(config));

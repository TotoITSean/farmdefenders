/**
 * External URLs used across the site, kept in one place so they are easy to
 * update. Links that no longer work are listed in README.md ("Content notes").
 */
export const LINKS = {
  /** Windows beta installer (≈ 567 MB, last modified Feb 2014). */
  windowsInstaller: 'https://s3.amazonaws.com/FarmDefenders/Farm+Defenders+Setup+(v0.998).exe',
  windowsInstallerBytes: 566_523_761,
  /** "Farm Facts" menu item. */
  farmFacts: 'https://www.totogeo.org/',
  /**
   * "databases" link on the home page. The original target
   * (www.totoagriculture.org) no longer responds; totoGEO is its successor.
   */
  databases: 'https://www.totogeo.org/',
  totogeoApp: 'https://www.totogeo.org/totogeo-app/?language=eng-us',
  theoryOfChange: 'https://www.totogeo.org/theory-of-change/?language=eng-us',
  partnering: 'https://www.totogeo.org/partnering.php',
  contactUs: 'https://www.totogeo.org/contact-us/?language=eng-us',
} as const;

export const SUPPORT_EMAIL_OBFUSCATED = 'phil.parker at insead dot edu';

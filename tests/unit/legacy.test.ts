import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { mapLegacyPath } from '../../src/client/legacy';

const OLD = 'eng-us/English/32.799796N/-117.13705E/US/San+Diego';

describe('mapLegacyPath (old WordPress URLs)', () => {
  it('maps pages to their new location', () => {
    assert.equal(mapLegacyPath(`${OLD}/play-farm-defenders/`), 'play-farm-defenders/');
    assert.equal(mapLegacyPath(`${OLD}/gameplay/`), 'gameplay/');
    assert.equal(mapLegacyPath(`${OLD}/help-real-farmers/`), 'help-real-farmers/');
    assert.equal(mapLegacyPath(`${OLD}/credits/`), 'credits/');
  });

  it('maps screenshot attachment pages to gallery anchors', () => {
    assert.equal(mapLegacyPath(`${OLD}/screen-shots/campaign/`), 'screen-shots/#campaign');
    assert.equal(mapLegacyPath(`${OLD}/screen-shots/rotation1/`), 'screen-shots/#rotation');
    assert.equal(mapLegacyPath(`${OLD}/screen-shots/`), 'screen-shots/');
  });

  it('keeps the language of old localized URLs when supported', () => {
    assert.equal(mapLegacyPath('fra-fr/French/48.85N/2.35E/FR/Paris/credits/'), 'fr/credits/');
    assert.equal(mapLegacyPath('ara-eg/Arabic/30.0N/31.2E/EG/Cairo/'), 'ar/');
    assert.equal(mapLegacyPath('deu-de/German/52.5N/13.4E/DE/Berlin/gameplay/'), 'gameplay/');
  });

  it('sends removed pages (forum, sample page) to the home page', () => {
    assert.equal(mapLegacyPath(`${OLD}/forum/`), '');
    assert.equal(mapLegacyPath(`${OLD}/`), '');
  });

  it('keeps the current locale prefix', () => {
    assert.equal(mapLegacyPath('fr/screen-shots/coffee/', ['fr', 'ar']), 'fr/screen-shots/#coffee');
  });

  it('returns null for unknown URLs', () => {
    assert.equal(mapLegacyPath('no/such/page'), null);
    assert.equal(mapLegacyPath('fr/nothing-here', ['fr']), null);
  });
});

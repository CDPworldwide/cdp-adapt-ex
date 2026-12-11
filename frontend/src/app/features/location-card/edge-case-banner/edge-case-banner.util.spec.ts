import type { HazardProfile } from '@pac-api/client';
import {
  getEdgeCaseBanner,
  type DisclosureSummary,
  type ShownProfile,
} from './edge-case-banner.util';

describe('getEdgeCaseBanner', () => {
  const disclosedHazards = [{ source: 'Disclosed' }] as unknown as HazardProfile[];
  const geeHazards = [{ source: 'GEE-Derived' }] as unknown as HazardProfile[];

  // The profile on screen
  const publicReport = (year: number, hazards = disclosedHazards): ShownProfile => ({
    disclosureYear: year,
    publicStatus: 'Public',
    hazards,
  });
  const nonPublicReport = (year: number): ShownProfile => ({
    disclosureYear: year,
    publicStatus: 'Non-Public',
    hazards: geeHazards,
  });
  const noReport = (year: number): ShownProfile => ({
    disclosureYear: year,
    publicStatus: 'GEE-Derived',
    hazards: geeHazards,
  });

  // What the org did in 2026, the latest year
  const history = (
    messageStatus: DisclosureSummary['messageStatus'],
    hasEverDisclosed = true,
  ): DisclosureSummary => ({ messageStatus, hasEverDisclosed, latestDisclosingYear: 2026 });
  const publicIn2026 = history('None');
  const nonPublicIn2026 = history('Advisory');
  const missed2026 = history('Warning');
  const neverDisclosed = history('Warning', false);

  it('scenario 1: public 2026 shows no banner', () => {
    expect(getEdgeCaseBanner(publicReport(2026), publicIn2026)).toBeNull();
  });

  it('scenario 2: non-public 2026 says the 2026 report is not public', () => {
    expect(getEdgeCaseBanner(nonPublicReport(2026), nonPublicIn2026)).toEqual({
      variant: 'non-public',
      params: { year: 2026 },
    });
  });

  it('scenario 3: public 2025, non-public 2026 explains why 2025 is showing', () => {
    expect(getEdgeCaseBanner(publicReport(2025), nonPublicIn2026)).toEqual({
      variant: 'latest-non-public',
      params: { year: 2026, displayYear: 2025 },
    });
  });

  it('scenario 4: public 2025, nothing for 2026 explains why 2025 is showing', () => {
    expect(getEdgeCaseBanner(publicReport(2025), missed2026)).toEqual({
      variant: 'latest-not-disclosed',
      params: { year: 2026, displayYear: 2025 },
    });
  });

  it('scenario 5: never disclosed names both years', () => {
    expect(getEdgeCaseBanner(noReport(2026), neverDisclosed)).toEqual({
      variant: 'never-disclosed',
      params: { year: 2026, previousYear: 2025 },
    });
  });

  it('non-public 2025, nothing for 2026 says only 2026 was missed', () => {
    const expected = { variant: 'not-disclosed', params: { year: 2026 } } as const;
    expect(getEdgeCaseBanner(nonPublicReport(2025), missed2026)).toEqual(expected);
    expect(getEdgeCaseBanner(noReport(2026), missed2026)).toEqual(expected);
  });

  it('a public report without hazards says none were disclosed', () => {
    expect(getEdgeCaseBanner(publicReport(2026, geeHazards), publicIn2026)).toEqual({
      variant: 'no-hazards',
      params: { year: 2026 },
    });
  });

  describe('before the history has loaded', () => {
    it('describes only the profile on screen', () => {
      expect(getEdgeCaseBanner(publicReport(2025), null)).toBeNull();
      expect(getEdgeCaseBanner(nonPublicReport(2025), null)).toEqual({
        variant: 'non-public',
        params: { year: 2025 },
      });
      expect(getEdgeCaseBanner(noReport(2025), null)).toEqual({
        variant: 'not-disclosed',
        params: { year: 2025 },
      });
    });
  });
});

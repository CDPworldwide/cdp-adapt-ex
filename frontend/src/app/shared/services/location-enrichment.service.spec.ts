import { LocationEnrichmentService } from './location-enrichment.service';
import type { LocationNameRecord } from './location-suggestion';

describe('LocationEnrichmentService', () => {
  let service: LocationEnrichmentService;

  const record = (
    organizationId: number,
    year: number,
    disclosureStatus: string,
    publicStatus: string,
  ): LocationNameRecord => ({
    organizationId,
    slug: `org-${organizationId}`,
    name: `Organization ${organizationId} (${year})`,
    country: 'Test country',
    disclosureStatus,
    publicStatus,
    disclosesToCDP: ['Submitted', 'Amended'].includes(disclosureStatus),
    isReportingLeader: false,
    year,
  });

  beforeEach(() => {
    service = new LocationEnrichmentService();
  });

  it('applies disclosure rules independently for each organization', () => {
    const records = [
      record(1, 2025, 'Submitted', 'Public'),
      record(1, 2026, 'Amended', 'Public'),
      record(2, 2025, 'Submitted', 'Public'),
      record(2, 2026, 'Submitted', 'Non-Public'),
      record(3, 2026, 'Submitted', 'Non-Public'),
      record(4, 2025, 'Submitted', 'Public'),
      record(4, 2026, 'Non-Disclosed', 'GEE-Derived'),
      record(5, 2025, 'Submitted', 'Non-Public'),
      record(5, 2026, 'Non-Disclosed', 'GEE-Derived'),
      record(6, 2026, 'Non-Disclosed', 'GEE-Derived'),
    ];

    const results = service.enrich(records, 2026);

    expect(results).toHaveSize(6);
    expect(
      results.map(({ organizationId, displayYear, messageStatus, hasEverDisclosed, year }) => ({
        organizationId,
        displayYear,
        messageStatus,
        hasEverDisclosed,
        year,
      })),
    ).toEqual([
      {
        organizationId: 1,
        displayYear: 2026,
        messageStatus: 'None',
        hasEverDisclosed: true,
        year: 2026,
      },
      {
        organizationId: 2,
        displayYear: 2025,
        messageStatus: 'Advisory',
        hasEverDisclosed: true,
        year: 2025,
      },
      {
        organizationId: 3,
        displayYear: null,
        messageStatus: 'Advisory',
        hasEverDisclosed: true,
        year: 2026,
      },
      {
        organizationId: 4,
        displayYear: 2025,
        messageStatus: 'Warning',
        hasEverDisclosed: true,
        year: 2025,
      },
      {
        organizationId: 5,
        displayYear: null,
        messageStatus: 'Warning',
        hasEverDisclosed: true,
        year: 2026,
      },
      {
        organizationId: 6,
        displayYear: null,
        messageStatus: 'Warning',
        hasEverDisclosed: false,
        year: 2026,
      },
    ]);
  });

  describe('with more than two disclosing years', () => {
    const summaryFor = (records: LocationNameRecord[], latestYear = 2027) => {
      const [{ messageStatus, displayYear, hasEverDisclosed }] = service.enrich(
        records,
        latestYear,
      );
      return { messageStatus, displayYear, hasEverDisclosed };
    };

    it('falls back to the most recent public year, even across a gap', () => {
      expect(summaryFor([record(1, 2025, 'Submitted', 'Public')])).toEqual({
        messageStatus: 'Warning',
        displayYear: 2025,
        hasEverDisclosed: true,
      });
    });

    it('falls back to the newest of several earlier public years', () => {
      const records = [
        record(1, 2025, 'Submitted', 'Public'),
        record(1, 2026, 'Submitted', 'Public'),
        record(1, 2027, 'Submitted', 'Non-Public'),
      ];

      expect(summaryFor(records)).toEqual({
        messageStatus: 'Advisory',
        displayYear: 2026,
        hasEverDisclosed: true,
      });
    });

    it('shows the latest year once it is public, whatever came before', () => {
      const records = [
        record(1, 2025, 'Submitted', 'Non-Public'),
        record(1, 2026, 'Non-Disclosed', 'GEE-Derived'),
        record(1, 2027, 'Submitted', 'Public'),
      ];

      expect(summaryFor(records)).toEqual({
        messageStatus: 'None',
        displayYear: 2027,
        hasEverDisclosed: true,
      });
    });

    it('treats an org that never disclosed in any year as never disclosed', () => {
      const records = [
        record(1, 2025, 'Non-Disclosed', 'GEE-Derived'),
        record(1, 2026, 'Non-Disclosed', 'GEE-Derived'),
        record(1, 2027, 'Non-Disclosed', 'GEE-Derived'),
      ];

      expect(summaryFor(records)).toEqual({
        messageStatus: 'Warning',
        displayYear: null,
        hasEverDisclosed: false,
      });
    });

    it('moves on to 2028, showing 2027 when 2028 was not disclosed', () => {
      const records = [
        record(1, 2025, 'Submitted', 'Public'),
        record(1, 2026, 'Non-Disclosed', 'GEE-Derived'),
        record(1, 2027, 'Submitted', 'Public'),
        record(1, 2028, 'Non-Disclosed', 'GEE-Derived'),
      ];

      expect(summaryFor(records, 2028)).toEqual({
        messageStatus: 'Warning',
        displayYear: 2027,
        hasEverDisclosed: true,
      });
    });

    it('moves on to 2028, showing 2028 once it is public', () => {
      const records = [
        record(1, 2027, 'Submitted', 'Public'),
        record(1, 2028, 'Amended', 'Public'),
      ];

      expect(summaryFor(records, 2028)).toEqual({
        messageStatus: 'None',
        displayYear: 2028,
        hasEverDisclosed: true,
      });
    });
  });
    
  it('uses the latest-year record only when that record is a public disclosure', () => {
    const results = service.enrich(
      [
        record(1, 2025, 'Submitted', 'Public'),
        record(1, 2026, 'Submitted', 'Non-Public'),
        record(1, 2026, 'Submitted', 'Public'),
      ],
      2026,
    );

    expect(results[0]).toEqual(
      jasmine.objectContaining({
        displayYear: 2025,
        year: 2025,
        messageStatus: 'Advisory',
      }),
    );
  });

  it('returns no enriched suggestions when there are no records', () => {
    expect(service.enrich([], 2026)).toEqual([]);
  });

  it('rejects records newer than the explicitly supplied latest year', () => {
    expect(() => service.enrich([record(1, 2026, 'Submitted', 'Public')], 2025)).toThrowError(
      'Location record year 2026 exceeds latest disclosing year 2025.',
    );
  });
});

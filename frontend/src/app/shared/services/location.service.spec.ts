import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { LocationService } from './location.service';
import type { LocationProfile } from '@pac-api/client';
import { LanguageService } from './language.service';

/** LocationService unit tests. */
describe('LocationService', () => {
  let service: LocationService;

  const mockLocationData: LocationProfile = {
    organizationId: 12345,
    name: 'Minas Gerais',
    countryName: 'Brazil',
    lat: -17.9302,
    lng: -43.7908,
    geometry: {
      type: 'Polygon',
      coordinates: [[[-17.9302, -43.7908]]],
    },
    isReportingLeader: true,
    hazards: {
      statistics: {
        populationExposedValue: 2400000,
        populationExposedPercentage: 11.4,
        gdpAtRiskValue: 225900000000,
        gdpAtRiskPercentage: 15.2,
        gdpAtRiskCurrencyCode: 'USD',
        vulnerableSectors: [],
      },
      hazards: [
        {
          hazard: {
            hazardType: 'Extreme heat' as any,
          },
          hazardRank: 1,
          source: 'CDP Climate Change 2023',
          description: 'Intensifying heatwaves...',
          vulnerableGroups: ['Women and girls'],
          proportionExposedRange: '11-20%',
          impact: 'Severe',
          mostExposedSectors: [],
        },
      ],
    },
    governmentActions: {
      goals: [],
      actions: [],
      projects: [],
    },
    solutions: {
      solutions: {},
    },
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        LocationService,
        {
          provide: LanguageService,
          useValue: {
            currentLang: () => 'en',
          },
        },
      ],
    });
    service = TestBed.inject(LocationService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should have getLocation method', () => {
    expect(service.getLocation).toBeDefined();
    expect(typeof service.getLocation).toBe('function');
  });

  it('should return an Observable from getLocation', () => {
    const result = service.getLocation('Test');
    expect(result).toBeDefined();
    expect(result.subscribe).toBeDefined();
  });

  it('fetches a location profile without a disclosure-year query', async () => {
    const response = new Response(JSON.stringify({ location: mockLocationData }), {
      headers: { 'Content-Type': 'application/json' },
    });
    const fetchSpy = spyOn(globalThis, 'fetch').and.resolveTo(response);

    await firstValueFrom(service.getLocation('Minas Gerais'));

    const request = fetchSpy.calls.mostRecent().args[0];
    const requestUrl = request instanceof Request ? request.url : String(request);
    expect(
      new URL(requestUrl, window.location.origin).searchParams.has('disclosing_year'),
    ).toBeFalse();
  });

  it('omits the disclosure-year query when resolving an organization by ID', async () => {
    const response = new Response(JSON.stringify({ location: mockLocationData }), {
      headers: { 'Content-Type': 'application/json' },
    });
    const fetchSpy = spyOn(globalThis, 'fetch').and.resolveTo(response);

    await firstValueFrom(service.getLocationByOrganizationId('12345'));

    const request = fetchSpy.calls.mostRecent().args[0];
    const requestUrl = request instanceof Request ? request.url : String(request);
    expect(
      new URL(requestUrl, window.location.origin).searchParams.has('disclosing_year'),
    ).toBeFalse();
  });

  it('returns one enriched location suggestion per organization', async () => {
    const response = new Response(
      JSON.stringify({
        locations: [
          {
            id: 1,
            name: 'Old name',
            disclosing_year: 2022,
            disclosure_status: 'Submitted',
            public_status: 'Public',
          },
          {
            id: 2,
            name: 'Another org',
            disclosing_year: 2024,
            disclosure_status: 'Submitted',
            public_status: 'Public',
          },
          {
            id: 1,
            name: 'Current name',
            disclosing_year: 2025,
            disclosure_status: 'Submitted',
            public_status: 'Non-Public',
          },
          {
            id: 1,
            name: 'Middle name',
            disclosing_year: 2023,
            disclosure_status: 'Non-Disclosed',
            public_status: 'GEE-Derived',
          },
        ],
      }),
      { headers: { 'Content-Type': 'application/json' } },
    );
    spyOn(globalThis, 'fetch').and.resolveTo(response);

    const suggestions = await firstValueFrom(service.getEnrichedLocationNames(2025));

    expect(
      suggestions.map(({ organizationId, name, year, displayYear, messageStatus }) => ({
        organizationId,
        name,
        year,
        displayYear,
        messageStatus,
      })),
    ).toEqual([
      {
        organizationId: 1,
        name: 'Old name',
        year: 2022,
        displayYear: 2022,
        messageStatus: 'Advisory',
      },
      {
        organizationId: 2,
        name: 'Another org',
        year: 2024,
        displayYear: 2024,
        messageStatus: 'Warning',
      },
    ]);
  });

  it('preserves the current latest-record suggestions until the latest year is wired', async () => {
    const response = new Response(
      JSON.stringify({
        locations: [
          { id: 1, name: 'Old name', disclosing_year: 2024 },
          { id: 1, name: 'Current name', disclosing_year: 2025 },
        ],
      }),
      { headers: { 'Content-Type': 'application/json' } },
    );
    spyOn(globalThis, 'fetch').and.resolveTo(response);

    const suggestions = await firstValueFrom(service.getAllLocationNames());

    expect(
      suggestions.map(({ organizationId, name, year }) => ({
        organizationId,
        name,
        year,
      })),
    ).toEqual([{ organizationId: 1, name: 'Current name', year: 2025 }]);
  });

  it('returns all location records with disclosure statuses', async () => {
    const response = new Response(
      JSON.stringify({
        locations: [
          {
            id: 1,
            name: 'Test City',
            disclosing_year: 2025,
            disclosure_status: 'Submitted',
            public_status: 'Public',
          },
          {
            id: 1,
            name: 'Test City',
            disclosing_year: 2026,
            disclosure_status: 'Submitted',
            public_status: 'Non-Public',
          },
        ],
      }),
      { headers: { 'Content-Type': 'application/json' } },
    );
    spyOn(globalThis, 'fetch').and.resolveTo(response);

    const records = await firstValueFrom(service.getAllLocationNameRecords());

    expect(
      records.map(({ organizationId, year, disclosureStatus, publicStatus }) => ({
        organizationId,
        year,
        disclosureStatus,
        publicStatus,
      })),
    ).toEqual([
      {
        organizationId: 1,
        year: 2025,
        disclosureStatus: 'Submitted',
        publicStatus: 'Public',
      },
      {
        organizationId: 1,
        year: 2026,
        disclosureStatus: 'Submitted',
        publicStatus: 'Non-Public',
      },
    ]);
  });

  describe('getLocation error handling', () => {
    xit('should handle errors from API and log them', (done) => {
      spyOn(console, 'error');

      // Skipped: This test requires a real API endpoint which causes timeouts in CI.
      // Error handling is tested through integration tests.
      service.getLocation('NonexistentLocation').subscribe({
        next: () => {
          done();
        },
        error: (err) => {
          expect(err).toBeDefined();
          expect(console.error).toHaveBeenCalled();
          done();
        },
      });
    });
  });

  describe('LocationProfile type', () => {
    it('should work with LocationProfile interface', () => {
      expect(mockLocationData.name).toBeDefined();
      expect(mockLocationData.lat).toBeDefined();
      expect(mockLocationData.hazards).toBeDefined();

      expect(typeof mockLocationData.name).toBe('string');
      expect(typeof mockLocationData.lat).toBe('number');
      expect(typeof mockLocationData.hazards).toBe('object');
    });
  });
});

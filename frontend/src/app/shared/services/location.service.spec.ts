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
    const result = service.getLocation('Test', 2025);
    expect(result).toBeDefined();
    expect(result.subscribe).toBeDefined();
  });

  it('should accept a location name and disclosing year', () => {
    expect(() => service.getLocation('Minas Gerais', 2025)).not.toThrow();
    expect(() => service.getLocation('São Paulo', 2025)).not.toThrow();
  });

  it('returns only the most recent location suggestion for each organization', async () => {
    const response = new Response(
      JSON.stringify({
        locations: [
          { id: 1, name: 'Old name', disclosing_year: 2022 },
          { id: 2, name: 'Another org', disclosing_year: 2024 },
          { id: 1, name: 'Current name', disclosing_year: 2025 },
          { id: 1, name: 'Middle name', disclosing_year: 2023 },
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
    ).toEqual([
      { organizationId: 1, name: 'Current name', year: 2025 },
      { organizationId: 2, name: 'Another org', year: 2024 },
    ]);
  });

  describe('getLocation error handling', () => {
    xit('should handle errors from API and log them', (done) => {
      spyOn(console, 'error');

      // Skipped: This test requires a real API endpoint which causes timeouts in CI.
      // Error handling is tested through integration tests.
      service.getLocation('NonexistentLocation', 2025).subscribe({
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

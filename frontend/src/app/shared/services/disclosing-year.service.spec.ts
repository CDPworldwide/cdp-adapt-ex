import { TestBed } from '@angular/core/testing';
import { environment } from '@env/environment';
import { DisclosingYearService } from './disclosing-year.service';

describe('DisclosingYearService', () => {
  let service: DisclosingYearService;
  const originalDefaultDisclosingYear = environment.defaultDisclosingYear;

  beforeEach(() => {
    environment.defaultDisclosingYear = 2020;
    TestBed.configureTestingModule({
      providers: [DisclosingYearService],
    });
    service = TestBed.inject(DisclosingYearService);
  });

  afterEach(() => {
    environment.defaultDisclosingYear = originalDefaultDisclosingYear;
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should initialize with the configured disclosing year', () => {
    expect(service.disclosingYear).toBe(2020);
  });

  it('should fall back to 2025 when no default disclosing year is configured', () => {
    expect(Reflect.deleteProperty(environment, 'defaultDisclosingYear')).toBeTrue();

    const serviceWithFallback = new DisclosingYearService();

    expect(serviceWithFallback.disclosingYear).toBe(2025);
  });

  it('should emit the current year and subsequent updates', () => {
    const years: number[] = [];
    service.disclosingYear$.subscribe((year) => years.push(year));

    service.setDisclosingYear(2026);
    service.setDisclosingYear(2027);

    expect(years).toEqual([2020, 2026, 2027]);
    expect(service.disclosingYear).toBe(2027);
  });
});

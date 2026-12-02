import { firstValueFrom } from 'rxjs';
import { DisclosureTrendsStatsService } from './disclosure-trends-stats.service';

describe('DisclosureTrendsStatsService', () => {
  let service: DisclosureTrendsStatsService;

  beforeEach(() => {
    service = new DisclosureTrendsStatsService();
  });

  it('returns the static summary for 2025', async () => {
    const summary = await firstValueFrom(service.getSummary(2025));

    expect(summary).toBeDefined();
  });

  it('returns the static summary for 2026', async () => {
    const summary = await firstValueFrom(service.getSummary(2026));

    expect(summary).toBeDefined();
  });

  it('throws for a year without configured static data', () => {
    expect(() => service.getSummary(2020)).toThrowError(
      'Static disclosure trends are not available for 2020.',
    );
  });
});

import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { SolutionsComponent } from './solutions.component';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { HazardEnum, SolutionCategoryEnum } from '@pac-api/client';
import { MOCK_LOCATION_DATA_WITH_SOLUTIONS, MOCK_SOLUTION_CARD } from './solutions.mock';

describe('SolutionsComponent', () => {
  let component: SolutionsComponent;
  let fixture: ComponentFixture<SolutionsComponent>;
  let dialog: jasmine.SpyObj<MatDialog>;

  beforeEach(async () => {
    const dialogSpy = jasmine.createSpyObj('MatDialog', ['open']);

    await TestBed.configureTestingModule({
      imports: [SolutionsComponent, TranslateModule.forRoot()],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    })
      .overrideComponent(SolutionsComponent, {
        remove: { imports: [MatDialogModule] },
        add: {
          providers: [{ provide: MatDialog, useValue: dialogSpy }],
        },
      })
      .compileComponents();

    fixture = TestBed.createComponent(SolutionsComponent);
    component = fixture.componentInstance;
    dialog = fixture.debugElement.injector.get(MatDialog) as jasmine.SpyObj<MatDialog>;

    const translateService = TestBed.inject(TranslateService);
    translateService.setTranslation('en', {
      locationCard: {
        govActions: {
          all: 'All',
        },
        hazardNames: {
          EXTREME_HEAT: 'Extreme Heat',
          URBAN_FLOODING: 'Urban Flooding',
        },
        solutionCategoryNames: {
          ENGINEERED_BUILT_ENVIRONMENT: 'Engineered and built environment actions',
          ECONOMIC: 'Economic actions',
          INFRASTRUCTURAL_ADAPTATION: 'Infrastructural adaptation',
          NATURE_BASED_SOLUTIONS: 'Nature-based solutions',
          PLANNING: 'Planning',
        },
        solutions: {
          hazardFiltersTitle: 'Hazard Filters',
          popularSolutionsTitle: 'Action Ideas from Peer Cities',
          sourceDescription: 'Source',
          ecoregionText: 'Similar climate conditions: {{ecoregion}}',
          ecoregionTooltip: 'Action Ideas are selected from matching peer jurisdictions.',
          ecoregionFallbackText:
            'Action ideas are matched using shared hazards from peer jurisdictions.',
          noSolutionsBanner: {
            title: 'Not all information was disclosed',
          },
          noSolutionsContent: {
            description: "Since we don't have hazard data",
          },
        },
      },
    });
    translateService.use('en');

    fixture.componentRef.setInput('data', MOCK_LOCATION_DATA_WITH_SOLUTIONS);
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should generate hazard filters including "All" and excluding "OTHERS"', () => {
    fixture.componentRef.setInput('data', {
      ...MOCK_LOCATION_DATA_WITH_SOLUTIONS,
      hazards: {
        statistics: { vulnerableSectors: [] },
        hazards: [
          { hazard: { hazardType: HazardEnum.EXTREME_HEAT }, hazardRank: 1 },
          { hazard: { hazardType: HazardEnum.OTHERS }, hazardRank: 2 },
          { hazard: { hazardType: HazardEnum.URBAN_FLOODING }, hazardRank: 3 },
        ],
      },
    });
    fixture.detectChanges();

    const filters = component.hazardFilters;
    expect(filters.length).toBe(3); // null + 2 hazards (OTHERS filtered out)
    expect(filters[0].type).toBeNull();
    expect(filters[1].type).toBe(HazardEnum.EXTREME_HEAT);
    expect(filters[2].type).toBe(HazardEnum.URBAN_FLOODING);
  });

  it('should filter categories based on selected hazard', () => {
    // Initially all categories with solutions should be present
    expect(component.categories.length).toBe(2);

    // Select EXTREME_HEAT (which matches MOCK_SOLUTION_CARD)
    component.selectHazard(HazardEnum.EXTREME_HEAT);
    expect(component.categories.length).toBe(1);
    expect(component.categories[0].solutions[0].solution).toBe('Test Solution');

    // Select URBAN_FLOODING (which matches Economic Solution)
    component.selectHazard(HazardEnum.URBAN_FLOODING);
    expect(component.categories.length).toBe(1);
    expect(component.categories[0].solutions[0].solution).toBe('Economic Solution');

    // Select null (All)
    component.selectHazard(null);
    expect(component.categories.length).toBe(2);
  });

  it('should render 2026 solution categories with their translated headings and cards', () => {
    fixture.componentRef.setInput('data', {
      ...MOCK_LOCATION_DATA_WITH_SOLUTIONS,
      disclosureYear: 2026,
      solutions: {
        solutions: {
          [SolutionCategoryEnum.INFRASTRUCTURAL_ADAPTATION]: [
            {
              ...MOCK_SOLUTION_CARD,
              solution: 'Hazard resistant infrastructure design and construction',
              solutionCategory: SolutionCategoryEnum.INFRASTRUCTURAL_ADAPTATION,
            },
          ],
          [SolutionCategoryEnum.NATURE_BASED_SOLUTIONS]: [
            {
              ...MOCK_SOLUTION_CARD,
              solution: 'Green spaces, afforestation and reforestation',
              solutionCategory: SolutionCategoryEnum.NATURE_BASED_SOLUTIONS,
            },
          ],
          [SolutionCategoryEnum.PLANNING]: [
            {
              ...MOCK_SOLUTION_CARD,
              solution: 'Disaster and/or hazard planning and preparedness',
              solutionCategory: SolutionCategoryEnum.PLANNING,
            },
          ],
        },
      },
    });
    fixture.detectChanges();

    expect(component.categories.map((c) => c.category)).toEqual([
      SolutionCategoryEnum.INFRASTRUCTURAL_ADAPTATION,
      SolutionCategoryEnum.NATURE_BASED_SOLUTIONS,
      SolutionCategoryEnum.PLANNING,
    ]);

    const compiled = fixture.nativeElement as HTMLElement;
    const headings = Array.from(compiled.querySelectorAll('h3')).map((el) =>
      el.textContent?.trim(),
    );
    expect(headings).toEqual([
      'Infrastructural adaptation',
      'Nature-based solutions',
      'Planning',
    ]);
    expect(compiled.querySelectorAll('article').length).toBe(3);
  });

  it('should open solution detail modal', () => {
    component.openSolutionDetail(MOCK_SOLUTION_CARD);
    expect(dialog.open).toHaveBeenCalled();
  });

  it('should track selected hazard correctly', () => {
    expect(component.isSelected(null)).toBeTrue();
    component.selectHazard(HazardEnum.EXTREME_HEAT);
    expect(component.isSelected(HazardEnum.EXTREME_HEAT)).toBeTrue();
    expect(component.isSelected(null)).toBeFalse();
  });

  it('should show the location ecoregion when available', () => {
    const compiled = fixture.nativeElement as HTMLElement;

    expect(compiled.textContent).toContain('Similar climate conditions: Temperate Conifer Forests');
    expect(compiled.textContent).not.toContain('Test Location is matched with peer jurisdictions');
    expect(compiled.textContent).not.toContain('Example peer jurisdictions shown');
    expect(compiled.textContent).not.toContain(
      'Action ideas are matched using shared hazards from peer jurisdictions.',
    );
  });

  it('should show shared-hazard fallback copy when ecoregion is unavailable', () => {
    fixture.componentRef.setInput('data', {
      ...MOCK_LOCATION_DATA_WITH_SOLUTIONS,
      ecoregion: null,
    });
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.textContent).toContain(
      'Action ideas are matched using shared hazards from peer jurisdictions.',
    );
    expect(compiled.textContent).not.toContain('Similar climate conditions');
  });

  // TODO: restore Solutions "No hazard data" empty-state banner dropped during UI redesign port.
  xit('should show empty state banner when no hazards are present', () => {
    fixture.componentRef.setInput('data', {
      ...MOCK_LOCATION_DATA_WITH_SOLUTIONS,
      hazards: {
        hazards: [],
      },
    });
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('.bg-cdp-purple')).toBeTruthy();
    expect(compiled.textContent).toContain('Not all information was disclosed');
    expect(compiled.textContent).toContain("Since we don't have hazard data");
  });
});

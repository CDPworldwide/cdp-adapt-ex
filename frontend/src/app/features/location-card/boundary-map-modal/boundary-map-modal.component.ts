import {
  Component,
  OnDestroy,
  OnInit,
  ViewChild,
  ViewEncapsulation,
  inject,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { BreakpointObserver, Breakpoints } from '@angular/cdk/layout';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { TranslateModule } from '@ngx-translate/core';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { HazardMapComponent } from '../../hazard-map/hazard-map';
import { CloseIconComponent } from '../../../shared/icons';

export interface BoundaryMapModalData {
  locationName: string;
  countryName?: string | null;
  lat: number;
  lng: number;
  geometry?: { [key: string]: unknown };
  calculatedBounds?: google.maps.LatLngBounds;
}

@Component({
  selector: 'app-boundary-map-modal',
  standalone: true,
  imports: [
    CommonModule,
    MatDialogModule,
    MatIconModule,
    MatTooltipModule,
    TranslateModule,
    HazardMapComponent,
    CloseIconComponent,
  ],
  templateUrl: './boundary-map-modal.component.html',
  styleUrl: './boundary-map-modal.component.css',
  encapsulation: ViewEncapsulation.None,
})
export class BoundaryMapModalComponent implements OnInit, OnDestroy {
  public readonly data = inject<BoundaryMapModalData>(MAT_DIALOG_DATA);
  private readonly dialogRef = inject(MatDialogRef<BoundaryMapModalComponent>);
  private readonly breakpointObserver = inject(BreakpointObserver);

  @ViewChild(HazardMapComponent) private hazardMap?: HazardMapComponent;

  calculatedBounds?: google.maps.LatLngBounds = this.data.calculatedBounds;

  readonly boundaryStyle: google.maps.Data.StyleOptions = {
    strokeColor: '#E81647',
    strokeWeight: 3,
    strokeOpacity: 0.95,
    fillColor: '#E81647',
    fillOpacity: 0.12,
  };

  readonly fitBoundsPadding = 48;

  private readonly destroy$ = new Subject<void>();

  ngOnInit(): void {
    this.breakpointObserver
      .observe([Breakpoints.Handset, '(max-width: 1023px)'])
      .pipe(takeUntil(this.destroy$))
      .subscribe((result) => {
        this.updateDialogSize(result.matches);
        this.hazardMap?.resizeAndFit();
      });

    this.dialogRef
      .afterOpened()
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => {
        this.hazardMap?.resizeAndFit();
      });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private updateDialogSize(isMobile: boolean): void {
    if (isMobile) {
      this.dialogRef.updateSize('100%', '100%');
      this.dialogRef.updatePosition({ top: '0', left: '0' });
    } else {
      this.dialogRef.updateSize('80vw', '80vh');
      this.dialogRef.updatePosition({ top: '', left: '' });
    }
  }

  updateCalculatedBounds(bounds: google.maps.LatLngBounds | undefined): void {
    this.calculatedBounds = bounds;
    this.hazardMap?.resizeAndFit();
  }

  resetView(): void {
    this.hazardMap?.resizeAndFit();
  }

  close(): void {
    this.dialogRef.close();
  }
}

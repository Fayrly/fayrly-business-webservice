import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';
import { EventService } from '../../core/api/event.service';
import { Event, EVENT_TYPE_LABEL } from '../../core/models/event.model';
import { Pagination } from '../../core/models/pagination.model';
import { errorMessage } from '../../core/util/errors';
import {
  formatDateTime,
  formatEventDate,
  formatNumber,
  formatPriceRange,
} from '../../core/util/format';
import { EmptyState } from '../../shared/ui/empty-state/empty-state';
import { ErrorState } from '../../shared/ui/error-state/error-state';
import { StatusBadge } from '../../shared/ui/status-badge/status-badge';

const PAGE_SIZE = 10;

@Component({
  selector: 'app-approvals',
  imports: [RouterLink, LucideAngularModule, StatusBadge, EmptyState, ErrorState],
  templateUrl: './approvals.html',
})
export class ApprovalsPage {
  private readonly eventsApi = inject(EventService);

  protected readonly events = signal<Event[]>([]);
  protected readonly pagination = signal<Pagination | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly notice = signal<string | null>(null);
  protected readonly actionError = signal<string | null>(null);
  protected readonly page = signal(1);
  protected readonly busyId = signal<string | null>(null);
  protected readonly rejectId = signal<string | null>(null);
  protected readonly rejectNote = signal('');
  protected readonly rejectError = signal<string | null>(null);

  constructor() {
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.eventsApi.listApprovals(this.page(), PAGE_SIZE).subscribe({
      next: (response) => {
        this.events.set(response.data);
        this.pagination.set(response.pagination);
        this.loading.set(false);
      },
      error: (error: unknown) => {
        this.error.set(errorMessage(error));
        this.loading.set(false);
      },
    });
  }

  protected approve(event: Event): void {
    if (this.busyId()) {
      return;
    }
    this.busyId.set(event.id);
    this.actionError.set(null);
    this.notice.set(null);
    this.eventsApi.reviewApproval(event.id, 'approved').subscribe({
      next: ({ data }) => {
        this.busyId.set(null);
        this.notice.set(`Event “${data.title}” disetujui dan sudah diterbitkan.`);
        this.afterDecision();
      },
      error: (error: unknown) => {
        this.busyId.set(null);
        this.actionError.set(errorMessage(error));
      },
    });
  }

  protected toggleReject(event: Event): void {
    if (this.rejectId() === event.id) {
      this.closeReject();
      return;
    }
    this.rejectId.set(event.id);
    this.rejectNote.set('');
    this.rejectError.set(null);
  }

  protected closeReject(): void {
    this.rejectId.set(null);
    this.rejectNote.set('');
    this.rejectError.set(null);
  }

  protected onNoteInput(input: globalThis.Event): void {
    this.rejectNote.set((input.target as HTMLTextAreaElement).value);
    this.rejectError.set(null);
  }

  protected reject(event: Event): void {
    if (this.busyId()) {
      return;
    }
    const note = this.rejectNote().trim();
    if (!note) {
      this.rejectError.set('Tuliskan alasan penolakan untuk organizer.');
      return;
    }
    this.busyId.set(event.id);
    this.actionError.set(null);
    this.notice.set(null);
    this.eventsApi.reviewApproval(event.id, 'rejected', note).subscribe({
      next: ({ data }) => {
        this.busyId.set(null);
        this.closeReject();
        this.notice.set(
          `Event “${data.title}” ditolak dan dikembalikan ke organizer untuk diperbaiki.`,
        );
        this.afterDecision();
      },
      error: (error: unknown) => {
        this.busyId.set(null);
        this.actionError.set(errorMessage(error));
      },
    });
  }

  protected goToPage(page: number): void {
    const totalPages = this.pagination()?.total_pages ?? 1;
    if (page < 1 || page > totalPages || page === this.page() || this.loading()) {
      return;
    }
    this.page.set(page);
    this.closeReject();
    this.load();
  }

  protected typeLabel(event: Event): string {
    return EVENT_TYPE_LABEL[event.type];
  }

  protected priceLabel(event: Event): string {
    return formatPriceRange(event.price_min, event.price_max, event.currency);
  }

  private afterDecision(): void {
    if (this.events().length === 1 && this.page() > 1) {
      this.page.update((page) => page - 1);
    }
    this.load();
  }

  protected readonly formatDateTime = formatDateTime;
  protected readonly formatEventDate = formatEventDate;
  protected readonly formatNumber = formatNumber;
}

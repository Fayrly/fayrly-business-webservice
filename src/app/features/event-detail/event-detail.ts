import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { map } from 'rxjs';
import { LucideAngularModule } from 'lucide-angular';
import { AuthService } from '../../core/api/auth.service';
import { EventService } from '../../core/api/event.service';
import { ReviewService } from '../../core/api/review.service';
import { PERMISSIONS } from '../../core/auth/permissions';
import {
  CatalogArtist,
  Event,
  EventArtist,
  EventArtistPayload,
  EventStatus,
  EVENT_STATUS_LABEL,
  EVENT_TYPE_LABEL,
  TicketType,
} from '../../core/models/event.model';
import { Review, ReviewSummary } from '../../core/models/review.model';
import { errorMessage } from '../../core/util/errors';
import { isEventEnded } from '../../core/util/event-status';
import { isAllowedImageSource } from '../../core/util/image-url';
import {
  formatDateTime,
  formatEventDate,
  formatLongDate,
  formatMoney,
  formatNumber,
  formatPriceRange,
  formatTimeRange,
} from '../../core/util/format';
import { ConfirmDialog } from '../../shared/ui/confirm-dialog/confirm-dialog';
import { ErrorState } from '../../shared/ui/error-state/error-state';
import { ImageUpload } from '../../shared/ui/image-upload/image-upload';
import { StatusBadge } from '../../shared/ui/status-badge/status-badge';

type PendingKind = 'cancel' | 'delete';

const REVIEW_PAGE_SIZE = 5;

@Component({
  selector: 'app-event-detail',
  imports: [RouterLink, LucideAngularModule, StatusBadge, ErrorState, ConfirmDialog, ImageUpload],
  templateUrl: './event-detail.html',
})
export class EventDetailPage {
  private readonly eventsApi = inject(EventService);
  private readonly reviewsApi = inject(ReviewService);
  private readonly auth = inject(AuthService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  private readonly eventId = this.route.snapshot.paramMap.get('id') ?? '';

  protected readonly canWrite = this.auth.has(PERMISSIONS.eventWrite);
  protected readonly canDelete = this.auth.has(PERMISSIONS.eventDelete);
  protected readonly canPublish = this.auth.has(PERMISSIONS.eventPublish);
  protected readonly canApprove = this.auth.has(PERMISSIONS.eventApprove);

  protected readonly event = signal<Event | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly notice = signal<string | null>(null);
  protected readonly actionError = signal<string | null>(null);
  protected readonly busy = signal(false);
  protected readonly pending = signal<PendingKind | null>(null);
  protected readonly confirming = signal(false);
  protected readonly approvalBusy = signal(false);
  protected readonly rejectOpen = signal(false);
  protected readonly rejectNote = signal('');
  protected readonly rejectError = signal<string | null>(null);

  protected readonly artists = signal<EventArtist[]>([]);
  protected readonly artistsLoading = signal(true);
  protected readonly artistsError = signal<string | null>(null);
  protected readonly artistFormOpen = signal(false);
  protected readonly artistBusy = signal(false);
  protected readonly artistError = signal<string | null>(null);
  protected readonly editingArtistId = signal<string | null>(null);
  protected readonly artistDraft = signal({ name: '', photo_url: '' });
  protected readonly artistToDelete = signal<EventArtist | null>(null);
  protected readonly artistDeleteBusy = signal(false);
  protected readonly catalogArtists = signal<CatalogArtist[]>([]);
  protected readonly catalogError = signal<string | null>(null);
  protected readonly artistMode = signal<'catalog' | 'custom'>('catalog');
  protected readonly selectedCatalogId = signal('');
  protected readonly selectedCatalog = computed(
    () => this.catalogArtists().find((artist) => artist.id === this.selectedCatalogId()) ?? null,
  );

  protected readonly ticketTypes = signal<TicketType[]>([]);
  protected readonly ticketsLoading = signal(true);
  protected readonly ticketsError = signal<string | null>(null);
  protected readonly capacityDrafts = signal<Record<string, number>>({});
  protected readonly capacityBusyId = signal<string | null>(null);
  protected readonly capacityError = signal<{ id: string; message: string } | null>(null);
  protected readonly addTicketOpen = signal(false);
  protected readonly addTicketBusy = signal(false);
  protected readonly addTicketError = signal<string | null>(null);
  protected readonly newTicket = signal({
    name: '',
    description: '',
    price: 0,
    capacity: 0,
  });

  protected readonly reviews = signal<Review[]>([]);
  protected readonly summary = signal<ReviewSummary | null>(null);
  protected readonly reviewsLoading = signal(true);
  protected readonly reviewsError = signal<string | null>(null);
  protected readonly reviewsPage = signal(1);
  protected readonly loadingMore = signal(false);
  protected readonly hasMore = signal(false);

  protected readonly editable = computed(() => {
    const event = this.event();
    return (
      !!event &&
      event.status !== 'completed' &&
      event.status !== 'cancelled' &&
      event.approval_status !== 'pending'
    );
  });

  protected readonly canSubmit = computed(() => {
    const event = this.event();
    return (
      this.canWrite &&
      !!event &&
      event.status === 'draft' &&
      event.approval_status !== 'pending' &&
      event.approval_status !== 'approved'
    );
  });

  protected readonly showApproval = computed(() => {
    const status = this.event()?.approval_status;
    return status === 'pending' || status === 'rejected';
  });

  protected readonly nextAction = computed<{ label: string; status: EventStatus } | null>(() => {
    const event = this.event();
    if (!event || !this.canPublish) {
      return null;
    }
    if (event.status === 'published') {
      return { label: 'Tandai berlangsung', status: 'ongoing' };
    }
    if (event.status === 'ongoing') {
      return { label: 'Tandai selesai', status: 'completed' };
    }
    return null;
  });

  protected readonly dialogTitle = computed(() =>
    this.pending() === 'delete' ? 'Hapus event' : 'Batalkan event',
  );
  protected readonly dialogMessage = computed(() => {
    const event = this.event();
    if (!event) {
      return '';
    }
    return this.pending() === 'delete'
      ? `Event “${event.title}” akan dihapus. Tindakan ini tidak bisa dibatalkan.`
      : `Event “${event.title}” akan berstatus dibatalkan dan tidak bisa dikembalikan ke draf.`;
  });

  constructor() {
    const state = this.route.snapshot.queryParamMap.get('state');
    if (state === 'submitted') {
      this.notice.set('Event sudah diajukan dan menunggu persetujuan admin.');
    } else if (state === 'draft') {
      this.notice.set('Draf event berhasil disimpan.');
    }
    this.load();
    this.loadArtists();
    this.loadCatalogArtists();
    this.loadTicketTypes();
    this.loadReviews(1, true);
  }

  protected loadCatalogArtists(): void {
    this.catalogError.set(null);
    this.eventsApi.listCatalogArtists().subscribe({
      next: (artists) => {
        this.catalogArtists.set(artists);
      },
      error: (error: unknown) => {
        this.catalogError.set(errorMessage(error));
      },
    });
  }

  protected load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.eventsApi.get(this.eventId).subscribe({
      next: ({ data }) => {
        this.event.set(data);
        this.loading.set(false);
      },
      error: (error: unknown) => {
        this.error.set(errorMessage(error));
        this.loading.set(false);
      },
    });
  }

  protected loadArtists(): void {
    this.artistsLoading.set(true);
    this.artistsError.set(null);
    this.eventsApi.listArtists(this.eventId).subscribe({
      next: (artists) => {
        this.artists.set(artists);
        this.artistsLoading.set(false);
      },
      error: (error: unknown) => {
        this.artistsError.set(errorMessage(error));
        this.artistsLoading.set(false);
      },
    });
  }

  protected toggleArtistForm(): void {
    if (this.artistFormOpen()) {
      this.closeArtistForm();
      return;
    }
    this.editingArtistId.set(null);
    this.artistMode.set(this.catalogArtists().length > 0 ? 'catalog' : 'custom');
    this.selectedCatalogId.set('');
    this.artistDraft.set({ name: '', photo_url: '' });
    this.artistError.set(null);
    if (this.catalogArtists().length === 0 && !this.catalogError()) {
      this.loadCatalogArtists();
    }
    this.artistFormOpen.set(true);
  }

  protected setArtistMode(mode: 'catalog' | 'custom'): void {
    this.artistMode.set(mode);
    this.artistError.set(null);
  }

  protected selectCatalogArtist(input: globalThis.Event): void {
    this.selectedCatalogId.set((input.target as HTMLSelectElement).value);
    this.artistError.set(null);
  }

  protected editArtist(artist: EventArtist): void {
    this.editingArtistId.set(artist.id);
    this.artistDraft.set({ name: artist.name, photo_url: artist.photo_url });
    this.artistError.set(null);
    this.artistFormOpen.set(true);
  }

  protected closeArtistForm(): void {
    this.artistFormOpen.set(false);
    this.editingArtistId.set(null);
    this.selectedCatalogId.set('');
    this.artistError.set(null);
  }

  protected updateArtistDraft(field: 'name' | 'photo_url', input: globalThis.Event): void {
    const value = (input.target as HTMLInputElement).value;
    this.artistDraft.update((draft) => ({ ...draft, [field]: value }));
    this.artistError.set(null);
  }

  protected setArtistPhoto(url: string): void {
    this.artistDraft.update((draft) => ({ ...draft, photo_url: url }));
    this.artistError.set(null);
  }

  protected saveArtist(): void {
    if (this.artistBusy()) {
      return;
    }
    const editingId = this.editingArtistId();
    const draft = this.artistDraft();
    const name = draft.name.trim();
    const photoUrl = draft.photo_url.trim();
    let payload: EventArtistPayload;

    if (!editingId && this.artistMode() === 'catalog') {
      const catalogId = this.selectedCatalogId();
      if (!catalogId) {
        this.artistError.set('Pilih artis dari daftar Fayrly atau tambah artis baru.');
        return;
      }
      payload = { artist_id: catalogId };
    } else {
      if (!name) {
        this.artistError.set('Nama artis wajib diisi.');
        return;
      }
      if (name.length > 120) {
        this.artistError.set('Nama artis maksimal 120 karakter.');
        return;
      }
      if (!isAllowedImageSource(photoUrl)) {
        this.artistError.set('Gambar tidak valid. Unggah ulang gambar.');
        return;
      }
      payload = { name, photo_url: photoUrl };
    }

    this.artistBusy.set(true);
    const request = editingId
      ? this.eventsApi.updateArtist(this.eventId, editingId, payload)
      : this.eventsApi.createArtist(this.eventId, payload);
    request.subscribe({
      next: ({ data }) => {
        this.artistBusy.set(false);
        this.artistFormOpen.set(false);
        this.editingArtistId.set(null);
        this.selectedCatalogId.set('');
        this.artistDraft.set({ name: '', photo_url: '' });
        this.artists.update((artists) =>
          editingId
            ? artists.map((artist) => (artist.id === data.id ? data : artist))
            : [...artists, data],
        );
        this.notice.set(
          editingId ? `Data artis “${data.name}” diperbarui.` : `Artis “${data.name}” ditambahkan.`,
        );
      },
      error: (error: unknown) => {
        this.artistBusy.set(false);
        this.artistError.set(errorMessage(error));
      },
    });
  }

  protected askRemoveArtist(artist: EventArtist): void {
    this.artistToDelete.set(artist);
  }

  protected closeRemoveArtist(): void {
    if (!this.artistDeleteBusy()) {
      this.artistToDelete.set(null);
    }
  }

  protected confirmRemoveArtist(): void {
    const artist = this.artistToDelete();
    if (!artist || this.artistDeleteBusy()) {
      return;
    }
    this.artistDeleteBusy.set(true);
    this.eventsApi.removeArtist(this.eventId, artist.id).subscribe({
      next: () => {
        this.artistDeleteBusy.set(false);
        this.artistToDelete.set(null);
        this.artists.update((artists) => artists.filter((item) => item.id !== artist.id));
        this.notice.set(`Artis “${artist.name}” dihapus dari lineup.`);
      },
      error: (error: unknown) => {
        this.artistDeleteBusy.set(false);
        this.artistToDelete.set(null);
        this.actionError.set(errorMessage(error));
      },
    });
  }

  protected loadTicketTypes(): void {
    this.ticketsLoading.set(true);
    this.ticketsError.set(null);
    this.eventsApi.listTicketTypes(this.eventId).subscribe({
      next: (tickets) => {
        this.ticketTypes.set(tickets);
        this.capacityDrafts.set({});
        this.ticketsLoading.set(false);
      },
      error: (error: unknown) => {
        this.ticketsError.set(errorMessage(error));
        this.ticketsLoading.set(false);
      },
    });
  }

  protected ticketQuotaLocked(): boolean {
    return !this.editable() || isEventEnded(this.event());
  }

  protected capacityValue(ticket: TicketType): number {
    return this.capacityDrafts()[ticket.id] ?? ticket.capacity;
  }

  protected onCapacityInput(ticket: TicketType, input: globalThis.Event): void {
    const value = Number((input.target as HTMLInputElement).value);
    this.capacityDrafts.update((drafts) => ({ ...drafts, [ticket.id]: value }));
    this.capacityError.set(null);
  }

  protected capacityInvalid(ticket: TicketType): boolean {
    const value = this.capacityValue(ticket);
    return !Number.isInteger(value) || value <= 0 || value < ticket.sold + ticket.reserved;
  }

  protected capacityChanged(ticket: TicketType): boolean {
    return this.capacityValue(ticket) !== ticket.capacity;
  }

  protected saveCapacity(ticket: TicketType): void {
    if (this.capacityBusyId() || !this.capacityChanged(ticket)) {
      return;
    }
    const capacity = this.capacityValue(ticket);
    if (this.capacityInvalid(ticket)) {
      this.capacityError.set({
        id: ticket.id,
        message: `Kuota minimal ${ticket.sold + ticket.reserved} karena tiket sudah terjual atau direservasi.`,
      });
      return;
    }
    this.capacityBusyId.set(ticket.id);
    this.capacityError.set(null);
    this.eventsApi.updateTicketCapacity(this.eventId, ticket.id, capacity).subscribe({
      next: ({ data }) => {
        this.capacityBusyId.set(null);
        this.ticketTypes.update((tickets) =>
          tickets.map((item) => (item.id === data.id ? data : item)),
        );
        this.capacityDrafts.update((drafts) => {
          const next = { ...drafts };
          delete next[data.id];
          return next;
        });
        this.notice.set(`Kuota “${data.name}” sekarang ${data.capacity} tiket.`);
      },
      error: (error: unknown) => {
        this.capacityBusyId.set(null);
        this.capacityError.set({ id: ticket.id, message: errorMessage(error) });
      },
    });
  }

  protected toggleAddTicket(): void {
    this.addTicketOpen.update((open) => !open);
    this.addTicketError.set(null);
  }

  protected updateNewTicket(field: 'name' | 'description' | 'price' | 'capacity', input: globalThis.Event): void {
    const raw = (input.target as HTMLInputElement | HTMLTextAreaElement).value;
    const value = field === 'price' || field === 'capacity' ? Number(raw) : raw;
    this.newTicket.update((ticket) => ({ ...ticket, [field]: value }));
    this.addTicketError.set(null);
  }

  protected addTicketType(): void {
    if (this.addTicketBusy()) {
      return;
    }
    const ticket = this.newTicket();
    const name = ticket.name.trim();
    if (!name) {
      this.addTicketError.set('Nama jenis tiket wajib diisi.');
      return;
    }
    if (!Number.isInteger(ticket.price) || ticket.price <= 0) {
      this.addTicketError.set('Harga tiket harus lebih dari 0.');
      return;
    }
    if (!Number.isInteger(ticket.capacity) || ticket.capacity <= 0) {
      this.addTicketError.set('Kuota tiket harus lebih dari 0.');
      return;
    }
    this.addTicketBusy.set(true);
    this.eventsApi
      .createTicketType(this.eventId, {
        name,
        description: ticket.description.trim(),
        price: ticket.price,
        capacity: ticket.capacity,
      })
      .subscribe({
        next: ({ data }) => {
          this.addTicketBusy.set(false);
          this.addTicketOpen.set(false);
          this.newTicket.set({ name: '', description: '', price: 0, capacity: 0 });
          this.ticketTypes.update((tickets) => [...tickets, data]);
          this.notice.set(`Jenis tiket “${data.name}” ditambahkan.`);
        },
        error: (error: unknown) => {
          this.addTicketBusy.set(false);
          this.addTicketError.set(errorMessage(error));
        },
      });
  }

  protected loadReviews(page: number, replace = false): void {
    if (replace) {
      this.reviewsLoading.set(true);
    } else {
      this.loadingMore.set(true);
    }
    this.reviewsError.set(null);

    this.reviewsApi.listForEvent(this.eventId, page, REVIEW_PAGE_SIZE).subscribe({
      next: (response) => {
        this.summary.set(response.summary);
        this.reviewsPage.set(page);
        this.hasMore.set(response.data.length === REVIEW_PAGE_SIZE);
        this.reviews.set(replace ? response.data : [...this.reviews(), ...response.data]);
        this.reviewsLoading.set(false);
        this.loadingMore.set(false);
      },
      error: (error: unknown) => {
        this.reviewsError.set(errorMessage(error));
        this.reviewsLoading.set(false);
        this.loadingMore.set(false);
      },
    });
  }

  protected loadMoreReviews(): void {
    this.loadReviews(this.reviewsPage() + 1);
  }

  protected transition(status: EventStatus): void {
    const event = this.event();
    if (!event || status === 'draft' || this.busy()) {
      return;
    }
    this.busy.set(true);
    this.actionError.set(null);
    this.eventsApi.changeStatus(event.id, status).subscribe({
      next: ({ data }) => {
        this.busy.set(false);
        this.event.set(data);
        this.notice.set(`Status event diperbarui menjadi ${EVENT_STATUS_LABEL[data.status]}.`);
      },
      error: (error: unknown) => {
        this.busy.set(false);
        this.actionError.set(errorMessage(error));
      },
    });
  }

  protected ask(kind: PendingKind): void {
    this.actionError.set(null);
    this.pending.set(kind);
  }

  protected closeDialog(): void {
    if (!this.confirming()) {
      this.pending.set(null);
    }
  }

  protected confirmPending(): void {
    const kind = this.pending();
    const event = this.event();
    if (!kind || !event || this.confirming()) {
      return;
    }
    this.confirming.set(true);

    const request =
      kind === 'delete'
        ? this.eventsApi.remove(event.id)
        : this.eventsApi.changeStatus(event.id, 'cancelled').pipe(
            map(() => undefined),
          );

    request.subscribe({
      next: () => {
        this.confirming.set(false);
        this.pending.set(null);
        if (kind === 'delete') {
          this.router.navigate(['/events'], { queryParams: { deleted: '1' } });
          return;
        }
        this.notice.set('Event dibatalkan.');
        this.load();
      },
      error: (error: unknown) => {
        this.confirming.set(false);
        this.pending.set(null);
        this.actionError.set(errorMessage(error));
      },
    });
  }

  protected submitForApproval(): void {
    const event = this.event();
    if (!event || this.busy() || !this.canSubmit()) {
      return;
    }
    this.busy.set(true);
    this.actionError.set(null);
    this.notice.set(null);
    this.eventsApi.submitForApproval(event.id).subscribe({
      next: ({ data }) => {
        this.busy.set(false);
        this.event.set(data);
        this.rejectOpen.set(false);
        this.notice.set('Event sudah diajukan dan menunggu persetujuan admin.');
      },
      error: (error: unknown) => {
        this.busy.set(false);
        this.actionError.set(errorMessage(error));
      },
    });
  }

  protected approve(): void {
    const event = this.event();
    if (!event || this.approvalBusy()) {
      return;
    }
    this.approvalBusy.set(true);
    this.actionError.set(null);
    this.eventsApi.reviewApproval(event.id, 'approved').subscribe({
      next: ({ data }) => {
        this.approvalBusy.set(false);
        this.event.set(data);
        this.rejectOpen.set(false);
        this.notice.set('Event disetujui dan sudah diterbitkan.');
      },
      error: (error: unknown) => {
        this.approvalBusy.set(false);
        this.actionError.set(errorMessage(error));
      },
    });
  }

  protected toggleReject(): void {
    this.rejectOpen.update((open) => !open);
    this.rejectError.set(null);
  }

  protected setRejectNote(event: globalThis.Event): void {
    this.rejectNote.set((event.target as HTMLTextAreaElement).value);
    this.rejectError.set(null);
  }

  protected reject(): void {
    const event = this.event();
    if (!event || this.approvalBusy()) {
      return;
    }
    const note = this.rejectNote().trim();
    if (!note) {
      this.rejectError.set('Tuliskan alasan penolakan untuk organizer.');
      return;
    }
    this.approvalBusy.set(true);
    this.actionError.set(null);
    this.eventsApi.reviewApproval(event.id, 'rejected', note).subscribe({
      next: ({ data }) => {
        this.approvalBusy.set(false);
        this.rejectOpen.set(false);
        this.rejectNote.set('');
        this.event.set(data);
        this.notice.set('Event ditolak dan dikembalikan ke organizer untuk diperbaiki.');
      },
      error: (error: unknown) => {
        this.approvalBusy.set(false);
        this.actionError.set(errorMessage(error));
      },
    });
  }

  protected typeLabel(type: Event['type']): string {
    return EVENT_TYPE_LABEL[type];
  }

  protected priceLabel(event: Event): string {
    return formatPriceRange(event.price_min, event.price_max, event.currency);
  }

  protected donationPercent(event: Event): number {
    const target = event.donation_target ?? 0;
    if (target <= 0) {
      return 0;
    }
    return Math.min(100, Math.round(((event.donation_raised ?? 0) / target) * 100));
  }

  protected stars(rating: number): number[] {
    const filled = Math.round(rating);
    return [1, 2, 3, 4, 5].map((value) => (value <= filled ? 1 : 0));
  }

  protected readonly formatLongDate = formatLongDate;
  protected readonly formatEventDate = formatEventDate;
  protected readonly formatTimeRange = formatTimeRange;
  protected readonly formatDateTime = formatDateTime;
  protected readonly formatMoney = formatMoney;
  protected readonly formatNumber = formatNumber;
  protected readonly isEventEnded = isEventEnded;
}

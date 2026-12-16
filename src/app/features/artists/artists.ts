import { Component, computed, inject, signal } from '@angular/core';
import { LucideAngularModule } from 'lucide-angular';
import { EventService } from '../../core/api/event.service';
import { CatalogArtist } from '../../core/models/event.model';
import { errorMessage } from '../../core/util/errors';
import { isAllowedImageSource } from '../../core/util/image-url';
import { ConfirmDialog } from '../../shared/ui/confirm-dialog/confirm-dialog';
import { EmptyState } from '../../shared/ui/empty-state/empty-state';
import { ErrorState } from '../../shared/ui/error-state/error-state';
import { ImageUpload } from '../../shared/ui/image-upload/image-upload';

@Component({
  selector: 'app-artists',
  imports: [LucideAngularModule, EmptyState, ErrorState, ConfirmDialog, ImageUpload],
  templateUrl: './artists.html',
})
export class ArtistsPage {
  private readonly eventsApi = inject(EventService);

  protected readonly artists = signal<CatalogArtist[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly notice = signal<string | null>(null);
  protected readonly actionError = signal<string | null>(null);
  protected readonly query = signal('');
  protected readonly filtered = computed(() => {
    const term = this.query().trim().toLowerCase();
    if (!term) {
      return this.artists();
    }
    return this.artists().filter((artist) => artist.name.toLowerCase().includes(term));
  });

  protected readonly formOpen = signal(false);
  protected readonly editingId = signal<string | null>(null);
  protected readonly draft = signal({ name: '', photo_url: '' });
  protected readonly formError = signal<string | null>(null);
  protected readonly busy = signal(false);
  protected readonly toDelete = signal<CatalogArtist | null>(null);
  protected readonly deleteBusy = signal(false);

  constructor() {
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.eventsApi.listCatalogArtists().subscribe({
      next: (artists) => {
        this.artists.set(artists);
        this.loading.set(false);
      },
      error: (error: unknown) => {
        this.error.set(errorMessage(error));
        this.loading.set(false);
      },
    });
  }

  protected onSearch(input: globalThis.Event): void {
    this.query.set((input.target as HTMLInputElement).value);
  }

  protected openCreate(): void {
    this.editingId.set(null);
    this.draft.set({ name: '', photo_url: '' });
    this.formError.set(null);
    this.actionError.set(null);
    this.formOpen.set(true);
  }

  protected openEdit(artist: CatalogArtist): void {
    this.editingId.set(artist.id);
    this.draft.set({ name: artist.name, photo_url: artist.photo_url });
    this.formError.set(null);
    this.actionError.set(null);
    this.formOpen.set(true);
  }

  protected closeForm(): void {
    if (this.busy()) {
      return;
    }
    this.formOpen.set(false);
    this.editingId.set(null);
    this.formError.set(null);
  }

  protected updateDraft(field: 'name' | 'photo_url', input: globalThis.Event): void {
    this.draft.update((draft) => ({
      ...draft,
      [field]: (input.target as HTMLInputElement).value,
    }));
    this.formError.set(null);
  }

  protected setPhotoUrl(url: string): void {
    this.draft.update((draft) => ({ ...draft, photo_url: url }));
    this.formError.set(null);
  }

  protected save(): void {
    if (this.busy()) {
      return;
    }
    const draft = this.draft();
    const name = draft.name.trim();
    const photoUrl = draft.photo_url.trim();
    if (!name) {
      this.formError.set('Nama artis wajib diisi.');
      return;
    }
    if (name.length > 120) {
      this.formError.set('Nama artis maksimal 120 karakter.');
      return;
    }
    if (!isAllowedImageSource(photoUrl)) {
      this.formError.set('Gambar tidak valid. Unggah ulang gambar.');
      return;
    }
    this.busy.set(true);
    const editingId = this.editingId();
    const request = editingId
      ? this.eventsApi.updateCatalogArtist(editingId, { name, photo_url: photoUrl })
      : this.eventsApi.createCatalogArtist({ name, photo_url: photoUrl });
    request.subscribe({
      next: ({ data }) => {
        this.busy.set(false);
        this.formOpen.set(false);
        this.editingId.set(null);
        this.draft.set({ name: '', photo_url: '' });
        this.artists.update((artists) =>
          editingId
            ? artists
                .map((artist) => (artist.id === data.id ? data : artist))
                .sort((a, b) => a.name.localeCompare(b.name))
            : [...artists, data].sort((a, b) => a.name.localeCompare(b.name)),
        );
        this.notice.set(
          editingId ? `Artis “${data.name}” diperbarui.` : `Artis “${data.name}” ditambahkan.`,
        );
      },
      error: (error: unknown) => {
        this.busy.set(false);
        this.formError.set(errorMessage(error));
      },
    });
  }

  protected askDelete(artist: CatalogArtist): void {
    this.actionError.set(null);
    this.toDelete.set(artist);
  }

  protected closeDelete(): void {
    if (!this.deleteBusy()) {
      this.toDelete.set(null);
    }
  }

  protected confirmDelete(): void {
    const artist = this.toDelete();
    if (!artist || this.deleteBusy()) {
      return;
    }
    this.deleteBusy.set(true);
    this.eventsApi.removeCatalogArtist(artist.id).subscribe({
      next: () => {
        this.deleteBusy.set(false);
        this.toDelete.set(null);
        this.artists.update((artists) => artists.filter((item) => item.id !== artist.id));
        this.notice.set(`Artis “${artist.name}” dihapus dari daftar.`);
      },
      error: (error: unknown) => {
        this.deleteBusy.set(false);
        this.toDelete.set(null);
        this.actionError.set(errorMessage(error));
      },
    });
  }
}

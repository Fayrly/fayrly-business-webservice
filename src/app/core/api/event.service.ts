import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { EMPTY, Observable, expand, map, reduce } from 'rxjs';
import {
  ApprovalDecision,
  CatalogArtist,
  CatalogArtistPayload,
  CreateTicketTypePayload,
  Event,
  EventArtist,
  EventArtistPayload,
  EventPayload,
  EventQuery,
  EventStatus,
  TicketType,
  UploadedImage,
} from '../models/event.model';
import { ListResponse } from '../models/pagination.model';

const ALL_PAGE_SIZE = 100;

@Injectable({ providedIn: 'root' })
export class EventService {
  private readonly http = inject(HttpClient);

  listMine(query: EventQuery = {}): Observable<ListResponse<Event>> {
    return this.http.get<ListResponse<Event>>('/events/mine', { params: toParams(query) });
  }

  listPublic(query: EventQuery = {}): Observable<ListResponse<Event>> {
    return this.http.get<ListResponse<Event>>('/events', { params: toParams(query) });
  }

  /** Loads every owned event, following the page_size cap of 100. */
  listAllMine(): Observable<Event[]> {
    return this.listMine({ page: 1, pageSize: ALL_PAGE_SIZE }).pipe(
      expand((response) =>
        response.pagination.page < response.pagination.total_pages
          ? this.listMine({ page: response.pagination.page + 1, pageSize: ALL_PAGE_SIZE })
          : EMPTY,
      ),
      reduce((acc, response) => acc.concat(response.data), [] as Event[]),
    );
  }

  get(id: string): Observable<{ data: Event }> {
    return this.http.get<{ data: Event }>(`/events/${id}`);
  }

  create(payload: EventPayload): Observable<{ data: Event }> {
    return this.http.post<{ data: Event }>('/events', payload);
  }

  update(id: string, payload: EventPayload): Observable<{ data: Event }> {
    return this.http.patch<{ data: Event }>(`/events/${id}`, payload);
  }

  changeStatus(id: string, status: Exclude<EventStatus, 'draft'>): Observable<{ data: Event }> {
    return this.http.post<{ data: Event }>(`/events/${id}/status`, { status });
  }

  submitForApproval(id: string): Observable<{ data: Event }> {
    return this.http.post<{ data: Event }>(`/events/${id}/submit`, {});
  }

  reviewApproval(
    id: string,
    decision: ApprovalDecision,
    notes = '',
  ): Observable<{ data: Event }> {
    return this.http.post<{ data: Event }>(`/events/${id}/approval`, { decision, notes });
  }

  listApprovals(page = 1, pageSize = 10): Observable<ListResponse<Event>> {
    const params = new HttpParams()
      .set('page', String(page))
      .set('page_size', String(pageSize));
    return this.http.get<ListResponse<Event>>('/events/approvals', { params });
  }

  listTicketTypes(eventId: string): Observable<TicketType[]> {
    return this.http
      .get<{ data: TicketType[] }>(`/events/${eventId}/ticket-types`)
      .pipe(map((response) => response.data));
  }

  createTicketType(
    eventId: string,
    payload: CreateTicketTypePayload,
  ): Observable<{ data: TicketType }> {
    return this.http.post<{ data: TicketType }>(`/events/${eventId}/ticket-types`, payload);
  }

  updateTicketCapacity(
    eventId: string,
    ticketTypeId: string,
    capacity: number,
  ): Observable<{ data: TicketType }> {
    return this.http.patch<{ data: TicketType }>(
      `/events/${eventId}/ticket-types/${ticketTypeId}`,
      { capacity },
    );
  }

  uploadImage(file: File): Observable<{ data: UploadedImage }> {
    const body = new FormData();
    body.append('file', file);
    return this.http.post<{ data: UploadedImage }>('/uploads', body);
  }

  listCatalogArtists(query = ''): Observable<CatalogArtist[]> {
    let params = new HttpParams();
    if (query.trim()) {
      params = params.set('q', query.trim());
    }
    return this.http
      .get<{ data: CatalogArtist[] }>('/artists', { params })
      .pipe(map((response) => response.data));
  }

  createCatalogArtist(payload: CatalogArtistPayload): Observable<{ data: CatalogArtist }> {
    return this.http.post<{ data: CatalogArtist }>('/artists', payload);
  }

  updateCatalogArtist(
    artistId: string,
    payload: CatalogArtistPayload,
  ): Observable<{ data: CatalogArtist }> {
    return this.http.patch<{ data: CatalogArtist }>(`/artists/${artistId}`, payload);
  }

  removeCatalogArtist(artistId: string): Observable<void> {
    return this.http.delete<void>(`/artists/${artistId}`);
  }

  listArtists(eventId: string): Observable<EventArtist[]> {
    return this.http
      .get<{ data: EventArtist[] }>(`/events/${eventId}/artists`)
      .pipe(map((response) => response.data));
  }

  createArtist(eventId: string, payload: EventArtistPayload): Observable<{ data: EventArtist }> {
    return this.http.post<{ data: EventArtist }>(`/events/${eventId}/artists`, payload);
  }

  updateArtist(
    eventId: string,
    artistId: string,
    payload: EventArtistPayload,
  ): Observable<{ data: EventArtist }> {
    return this.http.patch<{ data: EventArtist }>(
      `/events/${eventId}/artists/${artistId}`,
      payload,
    );
  }

  removeArtist(eventId: string, artistId: string): Observable<void> {
    return this.http.delete<void>(`/events/${eventId}/artists/${artistId}`);
  }

  remove(id: string): Observable<void> {
    return this.http.delete<void>(`/events/${id}`);
  }
}

function toParams(query: EventQuery): HttpParams {
  let params = new HttpParams();
  if (query.q) {
    params = params.set('q', query.q);
  }
  if (query.type) {
    params = params.set('type', query.type);
  }
  if (query.city) {
    params = params.set('city', query.city);
  }
  if (query.status) {
    params = params.set('status', query.status);
  }
  if (query.from) {
    params = params.set('from', query.from);
  }
  if (query.to) {
    params = params.set('to', query.to);
  }
  if (query.page) {
    params = params.set('page', String(query.page));
  }
  if (query.pageSize) {
    params = params.set('page_size', String(query.pageSize));
  }
  return params;
}

export type EventType = 'concert' | 'charity' | 'community';

export type EventStatus = 'draft' | 'published' | 'ongoing' | 'completed' | 'cancelled';

export type EventApprovalStatus = 'none' | 'pending' | 'approved' | 'rejected';

export interface Event {
  id: string;
  slug: string;
  title: string;
  description: string;
  type: EventType;
  status: EventStatus;
  venue_name: string;
  venue_address: string;
  city: string;
  country: string;
  starts_at: string;
  ends_at?: string | null;
  capacity: number;
  price_min: number;
  price_max: number;
  currency: string;
  cover_image_url: string;
  organizer_name: string;
  contact_email: string;
  contact_phone: string;
  tags: string[];
  beneficiary?: string;
  donation_target?: number;
  donation_raised?: number;
  created_by: string;
  created_by_name: string;
  updated_by?: string | null;
  published_at?: string | null;
  approval_status: EventApprovalStatus;
  approval_note: string;
  submitted_at?: string | null;
  reviewed_by?: string | null;
  reviewed_by_name?: string;
  reviewed_at?: string | null;
  created_at: string;
  updated_at: string;
  going_count: number;
  going_names: string[];
  review_count: number;
  rating_avg: number;
}

export interface EventQuery {
  q?: string;
  type?: EventType | '';
  city?: string;
  status?: EventStatus | '';
  from?: string;
  to?: string;
  page?: number;
  pageSize?: number;
}

export interface EventPayload {
  title: string;
  type: EventType;
  description: string;
  cover_image_url: string;
  organizer_name: string;
  contact_email: string;
  contact_phone: string;
  tags: string[];
  starts_at: string;
  ends_at?: string | null;
  venue_name: string;
  venue_address: string;
  city: string;
  country: string;
  capacity: number;
  price_min: number;
  price_max: number;
  currency: string;
  beneficiary?: string;
  donation_target?: number;
  artists?: EventArtistInput[];
}

export const EVENT_TYPE_LABEL: Record<EventType, string> = {
  concert: 'Konser',
  charity: 'Amal',
  community: 'Komunitas',
};

export const EVENT_STATUS_LABEL: Record<EventStatus, string> = {
  draft: 'Draf',
  published: 'Terbit',
  ongoing: 'Berlangsung',
  completed: 'Selesai',
  cancelled: 'Dibatalkan',
};

export const EVENT_APPROVAL_LABEL: Record<EventApprovalStatus, string> = {
  none: 'Belum diajukan',
  pending: 'Menunggu persetujuan',
  approved: 'Disetujui',
  rejected: 'Ditolak',
};

export interface EventArtist {
  id: string;
  event_id: string;
  catalog_artist_id?: string | null;
  name: string;
  role?: string;
  photo_url: string;
  created_at: string;
  updated_at: string;
}

export interface EventArtistInput {
  artist_id?: string;
  name?: string;
  photo_url?: string;
}

export type EventArtistPayload = EventArtistInput;

export interface CatalogArtist {
  id: string;
  name: string;
  photo_url: string;
  created_at?: string;
  updated_at?: string;
}

export interface CatalogArtistPayload {
  name: string;
  photo_url: string;
}

export interface UploadedImage {
  url: string;
  content_type: string;
  size: number;
}

export interface TicketType {
  id: string;
  event_id: string;
  name: string;
  description: string;
  price: number;
  currency: string;
  capacity: number;
  sold: number;
  reserved: number;
  available: number;
  active: boolean;
  created_at: string;
}

export interface CreateTicketTypePayload {
  name: string;
  description: string;
  price: number;
  capacity: number;
}

export type ApprovalDecision = 'approved' | 'rejected';

export const EVENT_STATUSES: EventStatus[] = [
  'draft',
  'published',
  'ongoing',
  'completed',
  'cancelled',
];

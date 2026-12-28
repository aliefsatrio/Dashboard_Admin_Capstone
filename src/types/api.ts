export interface ApiStandardResponse<T = unknown> {
  success: boolean
  message: string
  statusCode: number
  data: T
  token?: string
  user?: UserView
  national_numbers?: NationalHotline[]
}

export interface UserView {
  id: string
  full_name: string
  phone_number: string | null
  email: string | null
  is_verified: boolean
  is_active: boolean
  roles: string[]
  created_at: string
  permissions?: string[]
}

export interface AuthTokens {
  access_token: string
  refresh_token: string
  token_type: string
  expires_in: number
  user: UserView
}

export type ServiceCategory =
  | 'police'
  | 'fire'
  | 'hospital'
  | 'ambulance'
  | 'disaster'
  | 'sar'

export type HotlineCategory = 'all' | ServiceCategory

export type StatusVerifikasi =
  | 'web_resmi'
  | 'sudah_ditelepon'
  | 'terverifikasi'
  | 'belum_verifikasi'
  | 'osm'

export type CoordQuality = 'verified' | 'approx' | 'osm'

export interface EmergencyServiceAdmin {
  id: string
  ext_id: string | null
  name: string
  category: ServiceCategory
  phone_number: string
  phone_verified: boolean
  address: string | null
  city: string | null
  district: string | null
  latitude: number | null
  longitude: number | null
  coord_quality: CoordQuality | null
  is_24h: boolean
  source: string
  verified_at: string | null
  status_verifikasi: StatusVerifikasi
  note: string | null
  is_active: boolean
}

export interface NationalHotline {
  id: string
  number: string
  name: string
  category: HotlineCategory
  description: string | null
  sort_order: number
}

export interface RoleItem {
  id: string
  name: string
  description: string | null
  is_active: boolean
  permissions: string[]
}

export interface PermissionItem {
  id: string
  name: string
  description: string | null
  is_active: boolean
}

export type ReportStatus = 'pending_verification' | 'published' | 'rejected'

export interface AdminReportItem {
  id: string
  author_name: string
  is_anonymous: boolean
  category: string
  description: string
  address: string | null
  latitude?: number
  longitude?: number
  image_url: string
  status: ReportStatus
  created_at: string
  upvotes: number
  downvotes: number
  reports: number
  comments_count: number
  my_vote: string | null
  is_reported: boolean
  is_suspected_hoax: boolean
}

export interface CommentItem {
  id: string
  author_id?: string
  author_name: string
  text: string
  time_ago?: string
  created_at?: string
  is_mine?: boolean
}

export interface FeedPostItem {
  id: string
  author_name: string
  time_ago: string
  distance: string
  category: string
  title: string
  description: string
  image_url: string
  latitude: number
  longitude: number
  status: ReportStatus
  created_at: string
  upvotes: number
  downvotes: number
  reports: number
  comments_count: number
  my_vote: string | null
  is_reported: boolean
  is_suspected_hoax: boolean
}

export interface MonthlyStatItem {
  month: number
  total: number
  by_category: Record<string, number>
}

export interface AppReviewItem {
  id: string
  user_id: string
  user_name: string | null
  user_email: string | null
  feature: string
  rating: number
  content: string
  sentiment: 'positif' | 'netral' | 'negatif'
  confidence: number
  scores: Record<string, number>
  needs_attention: boolean
  model_used: string
  created_at: string
}

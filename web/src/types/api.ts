export interface ApiEnvelope<T> {
  code: number
  message: string
  data: T
  request_id: string
}

export interface CursorPage<T> {
  items: T[]
  next_cursor?: string
  has_more: boolean
  total: number
}

export interface User {
  id: number
  email: string
  nickname: string
  avatar: string
  bio: string
  city: string
  badges: string[]
  role: string
  pets?: Pet[]
  created_at: string
}

export interface TokenPair {
  access_token: string
  refresh_token: string
  expires_in: number
}

export interface Pet {
  id: number
  user_id: number
  owner?: User
  name: string
  species: 'cat' | 'dog' | 'exotic'
  breed: string
  gender: 'male' | 'female' | 'unknown'
  birthday: string
  adopted_at: string
  weight_kg: number
  neutered: boolean
  avatar: string
  personality_tags: string[]
  allergies: string
  bio: string
  follower_count: number
  created_at: string
}

export interface PetHealthLog {
  id: number
  pet_id: number
  user_id: number
  log_type: 'weight' | 'vaccine' | 'deworming' | 'grooming'
  title: string
  value_float?: number
  recorded_at: string
  next_due_at?: string
  notes: string
}

export interface MediaItem {
  url: string
  type: 'image' | 'video'
}

export interface ReviewMeta {
  product_name?: string
  brand?: string
  category?: string
  scores?: {
    palatability?: number
    ingredients?: number
    value?: number
    stool?: number
  }
  pros?: string
  cons?: string
  suitable_for?: string
}

export interface QAMeta {
  category?: string
  solved?: boolean
  accepted_comment_id?: number
}

export interface Post {
  id: number
  user_id: number
  author: User
  type: 'daily' | 'qa' | 'review'
  species: 'cat' | 'dog' | 'exotic' | 'all'
  title: string
  content: string
  media: MediaItem[]
  tags: string[]
  city: string
  review_meta?: ReviewMeta
  qa_meta?: QAMeta
  like_count: number
  bookmark_count: number
  comment_count: number
  linked_pets: Pet[]
  liked_by_me: boolean
  bookmarked_by_me: boolean
  created_at: string
}

export interface Comment {
  id: number
  post_id: number
  user_id: number
  author: User
  parent_id?: number
  content: string
  is_accepted: boolean
  created_at: string
}

export interface MapPoi {
  id: number
  creator_id: number
  name: string
  category: 'restaurant' | 'park' | 'hospital' | 'grooming'
  city: string
  address: string
  lat: number
  lng: number
  pet_rules: string[]
  open_hours: string
  rating: number
  review_count: number
  cover_url: string
  description: string
  created_at: string
}

export interface HelpOrder {
  id: number
  user_id: number
  author: User
  pet_id?: number
  pet?: Pet
  order_type: 'adoption' | 'lost_pet' | 'pet_sitting'
  status: 'open' | 'negotiating' | 'confirmed' | 'in_progress' | 'completed' | 'closed'
  title: string
  description: string
  city: string
  district: string
  lat: number
  lng: number
  contact_hint: string
  extra: Record<string, unknown>
  media: MediaItem[]
  created_at: string
}

export interface HelpRecord {
  id: number
  order_id: number
  user_id: number
  author: User
  record_type: 'adoption_apply' | 'lost_clue' | 'sitting_checkin' | 'review'
  content: string
  checklist: string[]
  media: MediaItem[]
  created_at: string
}

export interface AIAdvisorResponse {
  mode: string
  provider_mode: string
  injected_context: string
  emergency_alert: boolean
  matched_keywords: string[]
  hospitals: MapPoi[]
  answer: string
  disclaimer: string
}

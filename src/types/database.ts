export type Json = string | number | boolean | null | { [key: string]: Json } | Json[]

// ── Row types ──────────────────────────────────────────────────────────────

export interface ProfileRow {
  id: string
  email: string
  first_name: string | null
  role: 'customer' | 'admin'
  household_size: number | null
  cooking_experience: 'beginner' | 'intermediate' | 'confident' | 'expert' | null
  typical_cook_time: 'under15' | '15to30' | '30to60' | 'flexible' | null
  onboarding_completed: boolean
  consent_given: boolean
  created_at: string
  updated_at: string
}

export interface UserPreferencesRow {
  id: string
  user_id: string
  dietary_restrictions: string[]
  allergies: string[]
  food_preferences: string[]
  disliked_foods: string[]
  created_at: string
  updated_at: string
}

export interface IngredientRow {
  id: string
  user_id: string
  name: string
  quantity: string | null
  unit: string | null
  expiry_date: string | null
  status: 'available' | 'consumed' | 'discarded'
  source: 'manual' | 'photo_recognized' | 'admin_added'
  created_at: string
  updated_at: string
}

export interface RequestRow {
  id: string
  user_id: string
  request_type: 'photo_recognition' | 'meal_recommendation' | 'meal_plan'
  status: 'pending' | 'processing' | 'completed' | 'cancelled'
  assigned_to: string | null
  metadata: Json
  created_at: string
  updated_at: string
  completed_at: string | null
}

export interface KitchenPhotoRow {
  id: string
  user_id: string
  request_id: string | null
  storage_path: string
  status: 'pending' | 'processing' | 'completed'
  admin_notes: string | null
  created_at: string
}

export interface MealRecommendationRow {
  id: string
  request_id: string
  user_id: string
  meal_name: string
  description: string | null
  prep_time_min: number | null
  cook_time_min: number | null
  difficulty: 'easy' | 'medium' | 'hard' | null
  instructions: string | null
  image_url: string | null
  is_highlighted: boolean
  status: 'pending' | 'selected' | 'rejected' | 'cooked'
  position: number
  created_at: string
  updated_at: string
}

export interface RecipeIngredientRow {
  id: string
  recommendation_id: string
  name: string
  quantity: string | null
  unit: string | null
  is_available: boolean
  created_at: string
}

export interface MealPlanRow {
  id: string
  request_id: string
  user_id: string
  title: string | null
  start_date: string
  end_date: string
  status: 'draft' | 'published' | 'accepted' | 'rejected'
  created_at: string
  updated_at: string
}

export interface PlannedMealRow {
  id: string
  meal_plan_id: string
  user_id: string
  meal_date: string
  meal_type: 'breakfast' | 'lunch' | 'dinner' | null
  meal_name: string
  description: string | null
  prep_time_min: number | null
  cook_time_min: number | null
  instructions: string | null
  status: 'planned' | 'accepted' | 'rejected' | 'cooked' | 'swapped'
  created_at: string
  updated_at: string
}

export interface ShoppingListRow {
  id: string
  user_id: string
  name: string
  status: 'active' | 'completed'
  completed_at: string | null
  created_at: string
  updated_at: string
}

export interface ShoppingListItemRow {
  id: string
  shopping_list_id: string
  user_id: string
  name: string
  quantity: string | null
  unit: string | null
  category: 'produce' | 'dairy' | 'meat' | 'pantry' | 'frozen' | 'bakery' | 'beverages' | 'other'
  checked: boolean
  source: 'manual' | 'recipe' | 'meal_plan'
  source_ref_id: string | null
  created_at: string
  updated_at: string
}

export interface NotificationRow {
  id: string
  user_id: string
  title: string
  body: string | null
  type: 'info' | 'success' | 'warning'
  read: boolean
  related_id: string | null
  related_type: string | null
  created_at: string
}

export interface FeedbackRow {
  id: string
  user_id: string
  related_id: string | null
  related_type: string | null
  helped_decide: boolean | null
  without_foodflow: string | null
  highlights: string | null
  time_saved_min: number | null
  rating: number | null
  created_at: string
}

export interface AnalyticsEventRow {
  id: string
  user_id: string | null
  anon_user_id: string | null
  event_name: string
  session_id: string | null
  related_id: string | null
  related_type: string | null
  metadata: Json
  created_at: string
}

export interface PilotCommitmentRow {
  id: string
  user_id: string
  committed_at: string
  pilot_start: string | null
}

// ── Database schema ────────────────────────────────────────────────────────

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: ProfileRow
        Insert: {
          id: string
          email: string
          first_name?: string | null
          role?: 'customer' | 'admin'
          household_size?: number | null
          cooking_experience?: 'beginner' | 'intermediate' | 'confident' | 'expert' | null
          typical_cook_time?: 'under15' | '15to30' | '30to60' | 'flexible' | null
          onboarding_completed?: boolean
          consent_given?: boolean
        }
        Update: {
          id?: string
          email?: string
          first_name?: string | null
          role?: 'customer' | 'admin'
          household_size?: number | null
          cooking_experience?: 'beginner' | 'intermediate' | 'confident' | 'expert' | null
          typical_cook_time?: 'under15' | '15to30' | '30to60' | 'flexible' | null
          onboarding_completed?: boolean
          consent_given?: boolean
        }
      }
      user_preferences: {
        Row: UserPreferencesRow
        Insert: {
          id?: string
          user_id: string
          dietary_restrictions?: string[]
          allergies?: string[]
          food_preferences?: string[]
          disliked_foods?: string[]
        }
        Update: {
          dietary_restrictions?: string[]
          allergies?: string[]
          food_preferences?: string[]
          disliked_foods?: string[]
        }
      }
      ingredients: {
        Row: IngredientRow
        Insert: {
          id?: string
          user_id: string
          name: string
          quantity?: string | null
          unit?: string | null
          expiry_date?: string | null
          status?: 'available' | 'consumed' | 'discarded'
          source?: 'manual' | 'photo_recognized' | 'admin_added'
        }
        Update: {
          name?: string
          quantity?: string | null
          unit?: string | null
          expiry_date?: string | null
          status?: 'available' | 'consumed' | 'discarded'
          source?: 'manual' | 'photo_recognized' | 'admin_added'
        }
      }
      requests: {
        Row: RequestRow
        Insert: {
          id?: string
          user_id: string
          request_type: 'photo_recognition' | 'meal_recommendation' | 'meal_plan'
          status?: 'pending' | 'processing' | 'completed' | 'cancelled'
          assigned_to?: string | null
          metadata?: Json
          completed_at?: string | null
        }
        Update: {
          status?: 'pending' | 'processing' | 'completed' | 'cancelled'
          assigned_to?: string | null
          metadata?: Json
          completed_at?: string | null
        }
      }
      kitchen_photos: {
        Row: KitchenPhotoRow
        Insert: {
          id?: string
          user_id: string
          request_id?: string | null
          storage_path: string
          status?: 'pending' | 'processing' | 'completed'
          admin_notes?: string | null
        }
        Update: {
          status?: 'pending' | 'processing' | 'completed'
          admin_notes?: string | null
        }
      }
      meal_recommendations: {
        Row: MealRecommendationRow
        Insert: {
          id?: string
          request_id: string
          user_id: string
          meal_name: string
          description?: string | null
          prep_time_min?: number | null
          cook_time_min?: number | null
          difficulty?: 'easy' | 'medium' | 'hard' | null
          instructions?: string | null
          image_url?: string | null
          is_highlighted?: boolean
          status?: 'pending' | 'selected' | 'rejected' | 'cooked'
          position?: number
        }
        Update: {
          meal_name?: string
          description?: string | null
          prep_time_min?: number | null
          cook_time_min?: number | null
          difficulty?: 'easy' | 'medium' | 'hard' | null
          instructions?: string | null
          image_url?: string | null
          is_highlighted?: boolean
          status?: 'pending' | 'selected' | 'rejected' | 'cooked'
          position?: number
        }
      }
      recipe_ingredients: {
        Row: RecipeIngredientRow
        Insert: {
          id?: string
          recommendation_id: string
          name: string
          quantity?: string | null
          unit?: string | null
          is_available?: boolean
        }
        Update: {
          name?: string
          quantity?: string | null
          unit?: string | null
          is_available?: boolean
        }
      }
      meal_plans: {
        Row: MealPlanRow
        Insert: {
          id?: string
          request_id: string
          user_id: string
          title?: string | null
          start_date: string
          end_date: string
          status?: 'draft' | 'published' | 'accepted' | 'rejected'
        }
        Update: {
          title?: string | null
          start_date?: string
          end_date?: string
          status?: 'draft' | 'published' | 'accepted' | 'rejected'
        }
      }
      planned_meals: {
        Row: PlannedMealRow
        Insert: {
          id?: string
          meal_plan_id: string
          user_id: string
          meal_date: string
          meal_type?: 'breakfast' | 'lunch' | 'dinner' | null
          meal_name: string
          description?: string | null
          prep_time_min?: number | null
          cook_time_min?: number | null
          instructions?: string | null
          status?: 'planned' | 'accepted' | 'rejected' | 'cooked' | 'swapped'
        }
        Update: {
          meal_date?: string
          meal_type?: 'breakfast' | 'lunch' | 'dinner' | null
          meal_name?: string
          description?: string | null
          prep_time_min?: number | null
          cook_time_min?: number | null
          instructions?: string | null
          status?: 'planned' | 'accepted' | 'rejected' | 'cooked' | 'swapped'
        }
      }
      shopping_lists: {
        Row: ShoppingListRow
        Insert: {
          id?: string
          user_id: string
          name?: string
          status?: 'active' | 'completed'
          completed_at?: string | null
        }
        Update: {
          name?: string
          status?: 'active' | 'completed'
          completed_at?: string | null
        }
      }
      shopping_list_items: {
        Row: ShoppingListItemRow
        Insert: {
          id?: string
          shopping_list_id: string
          user_id: string
          name: string
          quantity?: string | null
          unit?: string | null
          category?: 'produce' | 'dairy' | 'meat' | 'pantry' | 'frozen' | 'bakery' | 'beverages' | 'other'
          checked?: boolean
          source?: 'manual' | 'recipe' | 'meal_plan'
          source_ref_id?: string | null
        }
        Update: {
          name?: string
          quantity?: string | null
          unit?: string | null
          category?: 'produce' | 'dairy' | 'meat' | 'pantry' | 'frozen' | 'bakery' | 'beverages' | 'other'
          checked?: boolean
          source?: 'manual' | 'recipe' | 'meal_plan'
        }
      }
      notifications: {
        Row: NotificationRow
        Insert: {
          id?: string
          user_id: string
          title: string
          body?: string | null
          type?: 'info' | 'success' | 'warning'
          read?: boolean
          related_id?: string | null
          related_type?: string | null
        }
        Update: {
          read?: boolean
        }
      }
      feedback: {
        Row: FeedbackRow
        Insert: {
          id?: string
          user_id: string
          related_id?: string | null
          related_type?: string | null
          helped_decide?: boolean | null
          without_foodflow?: string | null
          highlights?: string | null
          time_saved_min?: number | null
          rating?: number | null
        }
        Update: {
          helped_decide?: boolean | null
          without_foodflow?: string | null
          highlights?: string | null
          time_saved_min?: number | null
          rating?: number | null
        }
      }
      analytics_events: {
        Row: AnalyticsEventRow
        Insert: {
          id?: string
          user_id?: string | null
          anon_user_id?: string | null
          event_name: string
          session_id?: string | null
          related_id?: string | null
          related_type?: string | null
          metadata?: Json
        }
        Update: Record<string, never>
      }
      pilot_commitments: {
        Row: PilotCommitmentRow
        Insert: {
          id?: string
          user_id: string
          pilot_start?: string | null
        }
        Update: {
          pilot_start?: string | null
        }
      }
    }
    Views: { [_ in never]: never }
    Functions: { [_ in never]: never }
    Enums: { [_ in never]: never }
    CompositeTypes: { [_ in never]: never }
  }
}

// ── Convenience aliases ────────────────────────────────────────────────────

export type Profile = ProfileRow
export type UserPreferences = UserPreferencesRow
export type Ingredient = IngredientRow
export type Request = RequestRow
export type KitchenPhoto = KitchenPhotoRow
export type MealRecommendation = MealRecommendationRow
export type RecipeIngredient = RecipeIngredientRow
export type MealPlan = MealPlanRow
export type PlannedMeal = PlannedMealRow
export type ShoppingList = ShoppingListRow
export type ShoppingListItem = ShoppingListItemRow
export type Notification = NotificationRow
export type Feedback = FeedbackRow
export type AnalyticsEvent = AnalyticsEventRow

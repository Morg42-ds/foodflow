export type Json = string | number | boolean | null | { [key: string]: Json } | Json[]

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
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
        Insert: Omit<Database['public']['Tables']['profiles']['Row'], 'created_at' | 'updated_at'>
        Update: Partial<Database['public']['Tables']['profiles']['Insert']>
      }
      user_preferences: {
        Row: {
          id: string
          user_id: string
          dietary_restrictions: string[]
          allergies: string[]
          food_preferences: string[]
          disliked_foods: string[]
          created_at: string
          updated_at: string
        }
        Insert: Omit<Database['public']['Tables']['user_preferences']['Row'], 'id' | 'created_at' | 'updated_at'>
        Update: Partial<Database['public']['Tables']['user_preferences']['Insert']>
      }
      ingredients: {
        Row: {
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
        Insert: Omit<Database['public']['Tables']['ingredients']['Row'], 'id' | 'created_at' | 'updated_at'>
        Update: Partial<Database['public']['Tables']['ingredients']['Insert']>
      }
      requests: {
        Row: {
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
        Insert: Omit<Database['public']['Tables']['requests']['Row'], 'id' | 'created_at' | 'updated_at'>
        Update: Partial<Database['public']['Tables']['requests']['Insert']>
      }
      kitchen_photos: {
        Row: {
          id: string
          user_id: string
          request_id: string | null
          storage_path: string
          status: 'pending' | 'processing' | 'completed'
          admin_notes: string | null
          created_at: string
        }
        Insert: Omit<Database['public']['Tables']['kitchen_photos']['Row'], 'id' | 'created_at'>
        Update: Partial<Database['public']['Tables']['kitchen_photos']['Insert']>
      }
      meal_recommendations: {
        Row: {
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
        Insert: Omit<Database['public']['Tables']['meal_recommendations']['Row'], 'id' | 'created_at' | 'updated_at'>
        Update: Partial<Database['public']['Tables']['meal_recommendations']['Insert']>
      }
      recipe_ingredients: {
        Row: {
          id: string
          recommendation_id: string
          name: string
          quantity: string | null
          unit: string | null
          is_available: boolean
          created_at: string
        }
        Insert: Omit<Database['public']['Tables']['recipe_ingredients']['Row'], 'id' | 'created_at'>
        Update: Partial<Database['public']['Tables']['recipe_ingredients']['Insert']>
      }
      meal_plans: {
        Row: {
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
        Insert: Omit<Database['public']['Tables']['meal_plans']['Row'], 'id' | 'created_at' | 'updated_at'>
        Update: Partial<Database['public']['Tables']['meal_plans']['Insert']>
      }
      planned_meals: {
        Row: {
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
        Insert: Omit<Database['public']['Tables']['planned_meals']['Row'], 'id' | 'created_at' | 'updated_at'>
        Update: Partial<Database['public']['Tables']['planned_meals']['Insert']>
      }
      shopping_lists: {
        Row: {
          id: string
          user_id: string
          name: string
          status: 'active' | 'completed'
          completed_at: string | null
          created_at: string
          updated_at: string
        }
        Insert: Omit<Database['public']['Tables']['shopping_lists']['Row'], 'id' | 'created_at' | 'updated_at'>
        Update: Partial<Database['public']['Tables']['shopping_lists']['Insert']>
      }
      shopping_list_items: {
        Row: {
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
        Insert: Omit<Database['public']['Tables']['shopping_list_items']['Row'], 'id' | 'created_at' | 'updated_at'>
        Update: Partial<Database['public']['Tables']['shopping_list_items']['Insert']>
      }
      notifications: {
        Row: {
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
        Insert: Omit<Database['public']['Tables']['notifications']['Row'], 'id' | 'created_at'>
        Update: Partial<Database['public']['Tables']['notifications']['Insert']>
      }
      feedback: {
        Row: {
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
        Insert: Omit<Database['public']['Tables']['feedback']['Row'], 'id' | 'created_at'>
        Update: Partial<Database['public']['Tables']['feedback']['Insert']>
      }
      analytics_events: {
        Row: {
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
        Insert: Omit<Database['public']['Tables']['analytics_events']['Row'], 'id' | 'created_at'>
        Update: Partial<Database['public']['Tables']['analytics_events']['Insert']>
      }
      pilot_commitments: {
        Row: {
          id: string
          user_id: string
          committed_at: string
          pilot_start: string | null
        }
        Insert: Omit<Database['public']['Tables']['pilot_commitments']['Row'], 'id' | 'committed_at'>
        Update: Partial<Database['public']['Tables']['pilot_commitments']['Insert']>
      }
    }
  }
}

export type Profile = Database['public']['Tables']['profiles']['Row']
export type UserPreferences = Database['public']['Tables']['user_preferences']['Row']
export type Ingredient = Database['public']['Tables']['ingredients']['Row']
export type Request = Database['public']['Tables']['requests']['Row']
export type KitchenPhoto = Database['public']['Tables']['kitchen_photos']['Row']
export type MealRecommendation = Database['public']['Tables']['meal_recommendations']['Row']
export type RecipeIngredient = Database['public']['Tables']['recipe_ingredients']['Row']
export type MealPlan = Database['public']['Tables']['meal_plans']['Row']
export type PlannedMeal = Database['public']['Tables']['planned_meals']['Row']
export type ShoppingList = Database['public']['Tables']['shopping_lists']['Row']
export type ShoppingListItem = Database['public']['Tables']['shopping_list_items']['Row']
export type Notification = Database['public']['Tables']['notifications']['Row']
export type Feedback = Database['public']['Tables']['feedback']['Row']
export type AnalyticsEvent = Database['public']['Tables']['analytics_events']['Row']

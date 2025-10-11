import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://jrrignzklwjdigkdomps.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImpycmlnbnprbHdqZGlna2RvbXBzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTk0MjEyNTksImV4cCI6MjA3NDk5NzI1OX0.tmjdBiHWAkdK0KCVOqRpfCWbGn23UB3SHQgcrBirLHc';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// أنواع البيانات من قاعدة البيانات
export interface DoctorDB {
  id: string;
  phone_number: string;
  name?: string;
  clinic_name?: string;
  location?: string;
  specializations: string[];
  services: string[];
  certificates: string[];
  clinic_images: string[];
  is_new_user: boolean;
  is_admin?: boolean;
  created_at: string;
  updated_at: string;
}

export interface AppointmentDB {
  id: string;
  doctor_id: string;
  patient_name: string;
  pet_name: string;
  pet_type: string;
  appointment_date: string;
  appointment_time: string;
  reason: string;
  status: 'pending' | 'confirmed' | 'cancelled';
  patient_phone: string;
  notes?: string;
  created_at: string;
  updated_at: string;
}

// Delivery-related interfaces
export interface DeliveryPersonDB {
  id: string;
  phone_number: string;
  name: string;
  vehicle_type?: string;
  vehicle_number?: string;
  is_active: boolean;
  is_delivery_person: boolean;
  created_at: string;
  updated_at: string;
}

export interface DeliveryDB {
  id: string;
  user_id: string;
  delivery_person_id: string;
  delivery_type: 'appointment' | 'product' | 'boarding';
  appointment_id?: string;
  boarding_service_id?: string;
  order_id?: string;
  pet_id?: string;
  pickup_address: string;
  delivery_address: string;
  pickup_video_url?: string;
  dropoff_video_url?: string;
  status: string;
  request_status?: string;
  requested_at?: string;
  accepted_at?: string;
  rejected_at?: string;
  rejection_reason?: string;
  pickup_time?: string;
  dropoff_time?: string;
  current_location?: any;
  estimated_arrival?: string;
  special_instructions?: string;
  created_at: string;
  updated_at: string;
}

export interface DeliveryTrackingDB {
  id: string;
  delivery_id: string;
  status: string;
  location?: any;
  timestamp: string;
  notes?: string;
}

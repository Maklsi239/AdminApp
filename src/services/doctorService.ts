import { supabase, DoctorDB } from '../lib/supabase';
import { Doctor } from '../types';

// تحويل البيانات من قاعدة البيانات إلى نوع التطبيق
const mapDoctorFromDB = (doctorDB: DoctorDB): Doctor => ({
  id: doctorDB.id,
  phoneNumber: doctorDB.phone_number,
  name: doctorDB.name,
  clinicName: doctorDB.clinic_name,
  location: doctorDB.location,
  specializations: doctorDB.specializations,
  services: doctorDB.services,
  certificates: doctorDB.certificates,
  clinicImages: doctorDB.clinic_images,
  isNewUser: doctorDB.is_new_user,
  isAdmin: doctorDB.is_admin,
});

// تحويل البيانات من نوع التطبيق إلى قاعدة البيانات
const mapDoctorToDB = (doctor: Partial<Doctor>): Partial<DoctorDB> => ({
  phone_number: doctor.phoneNumber,
  name: doctor.name,
  clinic_name: doctor.clinicName,
  location: doctor.location,
  specializations: doctor.specializations,
  services: doctor.services,
  certificates: doctor.certificates,
  clinic_images: doctor.clinicImages,
  is_new_user: doctor.isNewUser,
});

export const doctorService = {
  // البحث عن طبيب برقم الهاتف
  async getDoctorByPhone(phoneNumber: string): Promise<Doctor | null> {
    try {
      const { data, error } = await supabase
        .from('doctors')
        .select('*')
        .eq('phone_number', phoneNumber)
        .single();

      if (error) {
        if (error.code === 'PGRST116') {
          // لا يوجد طبيب بهذا الرقم
          return null;
        }
        throw error;
      }

      return mapDoctorFromDB(data);
    } catch (error) {
      console.error('Error fetching doctor by phone:', error);
      throw error;
    }
  },

  // إنشاء طبيب جديد
  async createDoctor(doctor: Partial<Doctor>): Promise<Doctor> {
    try {
      const doctorData = mapDoctorToDB(doctor);
      
      const { data, error } = await supabase
        .from('doctors')
        .insert([doctorData])
        .select()
        .single();

      if (error) throw error;

      return mapDoctorFromDB(data);
    } catch (error) {
      console.error('Error creating doctor:', error);
      throw error;
    }
  },

  // تحديث بيانات الطبيب
  async updateDoctor(id: string, updates: Partial<Doctor>): Promise<Doctor> {
    try {
      const doctorData = mapDoctorToDB(updates);
      
      const { data, error } = await supabase
        .from('doctors')
        .update(doctorData)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;

      return mapDoctorFromDB(data);
    } catch (error) {
      console.error('Error updating doctor:', error);
      throw error;
    }
  },

  // تحديث تخصصات وخدمات الطبيب
  async updateDoctorSpecializationsAndServices(
    id: string, 
    specializations: string[], 
    services: string[]
  ): Promise<Doctor> {
    try {
      const { data, error } = await supabase
        .from('doctors')
        .update({
          specializations,
          services,
        })
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;

      return mapDoctorFromDB(data);
    } catch (error) {
      console.error('Error updating doctor specializations and services:', error);
      throw error;
    }
  },

  // تحديث معلومات الملف الشخصي
  async updateDoctorProfile(
    id: string,
    profileData: {
      name: string;
      clinicName: string;
      location: string;
      certificates: string[];
      clinicImages: string[];
    }
  ): Promise<Doctor> {
    try {
      const { data, error } = await supabase
        .from('doctors')
        .update({
          name: profileData.name,
          clinic_name: profileData.clinicName,
          location: profileData.location,
          certificates: profileData.certificates,
          clinic_images: profileData.clinicImages,
          is_new_user: false, // بعد إكمال الملف الشخصي يصبح مستخدم عادي
        })
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;

      return mapDoctorFromDB(data);
    } catch (error) {
      console.error('Error updating doctor profile:', error);
      throw error;
    }
  },
};

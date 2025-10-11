import { supabase, AppointmentDB } from '../lib/supabase';
import { Appointment } from '../types';

// تحويل البيانات من قاعدة البيانات إلى نوع التطبيق
const mapAppointmentFromDB = (appointmentDB: AppointmentDB): Appointment => ({
  id: appointmentDB.id,
  patientName: appointmentDB.patient_name,
  petName: appointmentDB.pet_name,
  petType: appointmentDB.pet_type,
  appointmentDate: appointmentDB.appointment_date,
  appointmentTime: appointmentDB.appointment_time,
  reason: appointmentDB.reason,
  status: appointmentDB.status,
  phoneNumber: appointmentDB.patient_phone,
});

export const appointmentService = {
  // الحصول على جميع مواعيد الطبيب
  async getDoctorAppointments(doctorId: string): Promise<Appointment[]> {
    try {
      const { data, error } = await supabase
        .from('appointments')
        .select('*')
        .eq('doctor_id', doctorId)
        .order('appointment_date', { ascending: true })
        .order('appointment_time', { ascending: true });

      if (error) throw error;

      return data.map(mapAppointmentFromDB);
    } catch (error) {
      console.error('Error fetching doctor appointments:', error);
      throw error;
    }
  },

  // الحصول على مواعيد الطبيب حسب الحالة
  async getDoctorAppointmentsByStatus(
    doctorId: string, 
    status: 'pending' | 'confirmed' | 'cancelled'
  ): Promise<Appointment[]> {
    try {
      const { data, error } = await supabase
        .from('appointments')
        .select('*')
        .eq('doctor_id', doctorId)
        .eq('status', status)
        .order('appointment_date', { ascending: true })
        .order('appointment_time', { ascending: true });

      if (error) throw error;

      return data.map(mapAppointmentFromDB);
    } catch (error) {
      console.error('Error fetching appointments by status:', error);
      throw error;
    }
  },

  // الحصول على مواعيد اليوم
  async getTodayAppointments(doctorId: string): Promise<Appointment[]> {
    try {
      const today = new Date().toISOString().split('T')[0];
      
      const { data, error } = await supabase
        .from('appointments')
        .select('*')
        .eq('doctor_id', doctorId)
        .eq('appointment_date', today)
        .order('appointment_time', { ascending: true });

      if (error) throw error;

      return data.map(mapAppointmentFromDB);
    } catch (error) {
      console.error('Error fetching today appointments:', error);
      throw error;
    }
  },

  // الحصول على مواعيد الأسبوع
  async getWeekAppointments(doctorId: string): Promise<Appointment[]> {
    try {
      const today = new Date();
      const weekStart = new Date(today);
      weekStart.setDate(today.getDate() - today.getDay());
      const weekEnd = new Date(weekStart);
      weekEnd.setDate(weekStart.getDate() + 6);

      const { data, error } = await supabase
        .from('appointments')
        .select('*')
        .eq('doctor_id', doctorId)
        .gte('appointment_date', weekStart.toISOString().split('T')[0])
        .lte('appointment_date', weekEnd.toISOString().split('T')[0])
        .order('appointment_date', { ascending: true })
        .order('appointment_time', { ascending: true });

      if (error) throw error;

      return data.map(mapAppointmentFromDB);
    } catch (error) {
      console.error('Error fetching week appointments:', error);
      throw error;
    }
  },

  // إنشاء موعد جديد (للمستخدمين في المستقبل)
  async createAppointment(appointment: {
    doctorId: string;
    patientName: string;
    petName: string;
    petType: string;
    appointmentDate: string;
    appointmentTime: string;
    reason: string;
    patientPhone: string;
    notes?: string;
  }): Promise<Appointment> {
    try {
      const { data, error } = await supabase
        .from('appointments')
        .insert([{
          doctor_id: appointment.doctorId,
          patient_name: appointment.patientName,
          pet_name: appointment.petName,
          pet_type: appointment.petType,
          appointment_date: appointment.appointmentDate,
          appointment_time: appointment.appointmentTime,
          reason: appointment.reason,
          patient_phone: appointment.patientPhone,
          notes: appointment.notes,
          status: 'pending',
        }])
        .select()
        .single();

      if (error) throw error;

      return mapAppointmentFromDB(data);
    } catch (error) {
      console.error('Error creating appointment:', error);
      throw error;
    }
  },

  // تحديث حالة الموعد
  async updateAppointmentStatus(
    appointmentId: string, 
    status: 'pending' | 'confirmed' | 'cancelled'
  ): Promise<Appointment> {
    try {
      const { data, error } = await supabase
        .from('appointments')
        .update({ status })
        .eq('id', appointmentId)
        .select()
        .single();

      if (error) throw error;

      return mapAppointmentFromDB(data);
    } catch (error) {
      console.error('Error updating appointment status:', error);
      throw error;
    }
  },

  // الحصول على إحصائيات المواعيد
  async getAppointmentStats(doctorId: string): Promise<{
    total: number;
    pending: number;
    confirmed: number;
    cancelled: number;
  }> {
    try {
      const { data, error } = await supabase
        .from('appointments')
        .select('status')
        .eq('doctor_id', doctorId);

      if (error) throw error;

      const stats = {
        total: data.length,
        pending: data.filter(a => a.status === 'pending').length,
        confirmed: data.filter(a => a.status === 'confirmed').length,
        cancelled: data.filter(a => a.status === 'cancelled').length,
      };

      return stats;
    } catch (error) {
      console.error('Error fetching appointment stats:', error);
      throw error;
    }
  },
};

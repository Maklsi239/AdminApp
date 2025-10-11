import { supabase } from '../lib/supabase';

// تعريف نوع خدمة المبيت
export interface BoardingService {
  id: string;
  petName: string;
  petType: string;
  startDate: string;
  endDate: string;
  dailyRate: number;
  totalAmount: number;
  status: 'pending' | 'confirmed' | 'cancelled' | 'completed';
  specialInstructions: string;
  ownerName: string;
  ownerPhone: string;
  createdAt: string;
}

// تحويل البيانات من قاعدة البيانات إلى نوع التطبيق
const mapBoardingServiceFromDB = (boardingDB: any, user?: any, pet?: any): BoardingService => ({
  id: boardingDB.id,
  petName: pet?.name || 'غير محدد',
  petType: pet?.type || 'غير محدد',
  startDate: boardingDB.start_date,
  endDate: boardingDB.end_date,
  dailyRate: boardingDB.daily_rate,
  totalAmount: boardingDB.total_amount,
  status: boardingDB.status,
  specialInstructions: boardingDB.special_instructions || '',
  ownerName: user?.first_name && user?.last_name ? `${user.first_name} ${user.last_name}` : 'مستخدم',
  ownerPhone: user?.phone || 'غير محدد',
  createdAt: boardingDB.created_at,
});

export const boardingService = {
  // الحصول على جميع خدمات المبيت للمركز
  async getBoardingServices(centerId: string): Promise<BoardingService[]> {
    try {
      console.log('🏠 Fetching boarding services for center ID:', centerId);
      console.log('🏠 Center ID type:', typeof centerId);
      console.log('🏠 Center ID length:', centerId.length);
      
      // جلب خدمات المبيت للمركز المحدد
      const { data: boardingData, error: boardingError } = await supabase
        .from('boarding_services')
        .select('*')
        .eq('institution_id', centerId)
        .order('created_at', { ascending: false });

      if (boardingError) {
        console.error('❌ Error fetching boarding services:', boardingError);
        throw boardingError;
      }
      
      console.log('📋 Raw boarding services from database:', boardingData);

      if (!Array.isArray(boardingData) || boardingData.length === 0) {
        console.log('📭 No boarding services found');
        return [];
      }

      // جلب بيانات المستخدمين والحيوانات الأليفة
      const userIds = [...new Set(boardingData.map(bs => bs.user_id).filter(Boolean))];
      const petIds = [...new Set(boardingData.map(bs => bs.pet_id).filter(Boolean))];

      const [usersResult, petsResult] = await Promise.all([
        userIds.length > 0 ? supabase
          .from('users')
          .select('id, first_name, last_name, phone')
          .in('id', userIds) : Promise.resolve({ data: [], error: null }),
        petIds.length > 0 ? supabase
          .from('pets')
          .select('id, name, type')
          .in('id', petIds) : Promise.resolve({ data: [], error: null })
      ]);

      const users = usersResult.data || [];
      const pets = petsResult.data || [];

      console.log('👥 Users data:', users);
      console.log('🐾 Pets data:', pets);

      // ربط البيانات
      const mappedServices = boardingData.map(boarding => {
        const user = users.find(u => u.id === boarding.user_id);
        const pet = pets.find(p => p.id === boarding.pet_id);
        return mapBoardingServiceFromDB(boarding, user, pet);
      });

      console.log('✅ Mapped boarding services:', mappedServices);
      return mappedServices;
    } catch (error) {
      console.error('Error fetching boarding services:', error);
      throw error;
    }
  },

  // الحصول على خدمات المبيت حسب الحالة
  async getBoardingServicesByStatus(
    centerId: string, 
    status: 'pending' | 'confirmed' | 'cancelled' | 'completed'
  ): Promise<BoardingService[]> {
    try {
      const { data: boardingData, error: boardingError } = await supabase
        .from('boarding_services')
        .select('*')
        .eq('institution_id', centerId)
        .eq('status', status)
        .order('created_at', { ascending: false });

      if (boardingError) throw boardingError;

      if (!Array.isArray(boardingData) || boardingData.length === 0) {
        return [];
      }

      // جلب بيانات المستخدمين والحيوانات الأليفة
      const userIds = [...new Set(boardingData.map(bs => bs.user_id).filter(Boolean))];
      const petIds = [...new Set(boardingData.map(bs => bs.pet_id).filter(Boolean))];

      const [usersResult, petsResult] = await Promise.all([
        userIds.length > 0 ? supabase
          .from('users')
          .select('id, first_name, last_name, phone')
          .in('id', userIds) : Promise.resolve({ data: [], error: null }),
        petIds.length > 0 ? supabase
          .from('pets')
          .select('id, name, type')
          .in('id', petIds) : Promise.resolve({ data: [], error: null })
      ]);

      const users = usersResult.data || [];
      const pets = petsResult.data || [];

      return boardingData.map(boarding => {
        const user = users.find(u => u.id === boarding.user_id);
        const pet = pets.find(p => p.id === boarding.pet_id);
        return mapBoardingServiceFromDB(boarding, user, pet);
      });
    } catch (error) {
      console.error('Error fetching boarding services by status:', error);
      throw error;
    }
  },

  // تحديث حالة خدمة المبيت
  async updateBoardingServiceStatus(
    serviceId: string, 
    status: 'pending' | 'confirmed' | 'cancelled' | 'completed'
  ): Promise<BoardingService> {
    try {
      const { data, error } = await supabase
        .from('boarding_services')
        .update({ status })
        .eq('id', serviceId)
        .select()
        .single();

      if (error) throw error;

      // جلب بيانات المستخدم والحيوان الأليف
      const [userResult, petResult] = await Promise.all([
        supabase
          .from('users')
          .select('id, first_name, last_name, phone')
          .eq('id', data.user_id)
          .single(),
        data.pet_id ? supabase
          .from('pets')
          .select('id, name, type')
          .eq('id', data.pet_id)
          .single() : Promise.resolve({ data: null, error: null })
      ]);

      const user = userResult.data;
      const pet = petResult.data;

      return mapBoardingServiceFromDB(data, user, pet);
    } catch (error) {
      console.error('Error updating boarding service status:', error);
      throw error;
    }
  },

  // الحصول على إحصائيات خدمات المبيت
  async getBoardingServiceStats(centerId: string): Promise<{
    total: number;
    pending: number;
    confirmed: number;
    cancelled: number;
    completed: number;
  }> {
    try {
      const { data, error } = await supabase
        .from('boarding_services')
        .select('status')
        .eq('institution_id', centerId);

      if (error) throw error;

      const stats = {
        total: data.length,
        pending: data.filter(s => s.status === 'pending').length,
        confirmed: data.filter(s => s.status === 'confirmed').length,
        cancelled: data.filter(s => s.status === 'cancelled').length,
        completed: data.filter(s => s.status === 'completed').length,
      };

      return stats;
    } catch (error) {
      console.error('Error fetching boarding service stats:', error);
      throw error;
    }
  },
};

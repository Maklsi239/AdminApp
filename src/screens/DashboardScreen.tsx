import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { COLORS, SPACING, FONT_SIZES } from '../utils/constants';
import { Appointment } from '../types';
import { appointmentService } from '../services/appointmentService';
import { boardingService, BoardingService } from '../services/boardingService';
import { supabase } from '../lib/supabase';

interface DashboardScreenProps {
  doctorName: string;
  clinicName: string;
  doctorId: string;
  onEditProfile: () => void;
  onLogout: () => void;
}

export const DashboardScreen: React.FC<DashboardScreenProps> = ({
  doctorName,
  clinicName,
  doctorId,
  onEditProfile,
  onLogout,
}) => {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [boardingServices, setBoardingServices] = useState<BoardingService[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedFilter, setSelectedFilter] = useState<'all' | 'pending' | 'confirmed'>('all');
  const [selectedTab, setSelectedTab] = useState<'appointments' | 'boarding'>('appointments');
  const [loading, setLoading] = useState(true);
  const [notification, setNotification] = useState<string | null>(null);

  // Function to show new appointment notification
  const setNewAppointmentNotification = (message: string) => {
    setNotification(message);
    // Auto-hide notification after 3 seconds
    setTimeout(() => {
      setNotification(null);
    }, 3000);
  };

  // تحميل المواعيد من قاعدة البيانات
  const loadAppointments = async () => {
    try {
      const data = await appointmentService.getDoctorAppointments(doctorId);
      setAppointments(data);
    } catch (error) {
      console.error('Error loading appointments:', error);
    }
  };

  // تحميل خدمات المبيت من قاعدة البيانات
  const loadBoardingServices = async () => {
    try {
      console.log('🏠 Loading boarding services for doctor ID:', doctorId);
      console.log('🏠 Doctor ID type:', typeof doctorId);
      console.log('🏠 Doctor ID length:', doctorId.length);
      
      // Test direct call to boarding service function
      const data = await boardingService.getBoardingServices(doctorId);
      console.log('🏠 Boarding services loaded:', data.length, 'services');
      console.log('🏠 Boarding services data:', data);
      setBoardingServices(data);
      console.log('🏠 Boarding services state updated');
    } catch (error) {
      console.error('❌ Error loading boarding services:', error);
      console.error('❌ Error details:', error);
    }
  };

  // تحميل جميع البيانات
  const loadAllData = async () => {
    setLoading(true);
    try {
      console.log('🔄 Loading all data for doctor ID:', doctorId);
      console.log('🔄 Loading appointments...');
      await loadAppointments();
      console.log('🔄 Loading boarding services...');
      await loadBoardingServices();
      console.log('✅ All data loaded successfully');
    } catch (error) {
      console.error('❌ Error loading data:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    console.log('🏠 DashboardScreen mounted with doctor ID:', doctorId);
    console.log('🏠 Doctor name:', doctorName);
    console.log('🏠 Clinic name:', clinicName);
    
    // Test if this is the boarding institution
    if (doctorId === 'a1b2c3d4-e5f6-7890-abcd-ef1234567890') {
      console.log('🏠 ===== BOARDING INSTITUTION DETECTED =====');
      console.log('🏠 This is the boarding institution - should load boarding services');
      console.log('🏠 Expected: 21+ boarding services should appear');
      console.log('🏠 ==========================================');
    } else {
      console.log('🏥 ===== REGULAR CLINIC DOCTOR =====');
      console.log('🏥 This is a regular clinic doctor - should load appointments');
      console.log('🏥 Doctor ID:', doctorId);
      console.log('🏥 ==================================');
    }
    
    loadAllData();
  }, [doctorId]);

  // Real-time subscription for appointments
  useEffect(() => {
    console.log('🔔 Setting up real-time subscription for doctor:', doctorId);
    
    const subscription = supabase
      .channel('appointments_changes')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'appointments',
          filter: `doctor_id=eq.${doctorId}`,
        },
        (payload) => {
          console.log('🔔 New appointment received:', payload);
          setNewAppointmentNotification('موعد طبي جديد!');
          loadAppointments(); // Reload appointments
        }
      )
      .subscribe((status) => {
        console.log('🔔 Subscription status:', status);
      });

    return () => {
      console.log('🔔 Unsubscribing from appointments');
      subscription.unsubscribe();
    };
  }, [doctorId]);

  // Real-time subscription for boarding services
  useEffect(() => {
    console.log('🏠 Setting up real-time subscription for boarding institution:', doctorId);
    
    const subscription = supabase
      .channel('boarding_services_changes')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'boarding_services',
          filter: `institution_id=eq.${doctorId}`,
        },
        (payload) => {
          console.log('🏠 New boarding service received:', payload);
          setNewAppointmentNotification('خدمة مبيت جديدة!');
          loadBoardingServices(); // Reload boarding services
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'boarding_services',
          filter: `institution_id=eq.${doctorId}`,
        },
        (payload) => {
          console.log('🏠 Boarding service updated:', payload);
          loadBoardingServices(); // Reload boarding services
        }
      )
      .subscribe((status) => {
        console.log('🏠 Boarding subscription status:', status);
      });

    return () => {
      console.log('🏠 Unsubscribing from boarding services');
      subscription.unsubscribe();
    };
  }, [doctorId]);

  const onRefresh = () => {
    setRefreshing(true);
    loadAllData();
  };

  const filteredAppointments = appointments.filter(appointment => {
    if (selectedFilter === 'all') return true;
    return appointment.status === selectedFilter;
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending':
        return COLORS.textSecondary;
      case 'confirmed':
        return COLORS.success;
      case 'cancelled':
        return COLORS.error;
      default:
        return COLORS.textSecondary;
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'pending':
        return 'في الانتظار';
      case 'confirmed':
        return 'مؤكد';
      case 'cancelled':
        return 'ملغي';
      default:
        return status;
    }
  };

  const renderAppointmentCard = (appointment: Appointment) => (
    <View key={appointment.id} style={styles.appointmentCard}>
      <View style={styles.appointmentHeader}>
        <Text style={styles.petName}>{appointment.petName}</Text>
        <View style={[styles.statusBadge, { backgroundColor: getStatusColor(appointment.status) }]}>
          <Text style={styles.statusText}>{getStatusText(appointment.status)}</Text>
        </View>
      </View>
      
      <View style={styles.appointmentDetails}>
        <Text style={styles.detailText}>
          <Text style={styles.detailLabel}>المالك: </Text>
          {appointment.patientName}
        </Text>
        <Text style={styles.detailText}>
          <Text style={styles.detailLabel}>نوع الحيوان: </Text>
          {appointment.petType}
        </Text>
        <Text style={styles.detailText}>
          <Text style={styles.detailLabel}>التاريخ: </Text>
          {appointment.appointmentDate}
        </Text>
        <Text style={styles.detailText}>
          <Text style={styles.detailLabel}>الوقت: </Text>
          {appointment.appointmentTime}
        </Text>
        <Text style={styles.detailText}>
          <Text style={styles.detailLabel}>السبب: </Text>
          {appointment.reason}
        </Text>
        <Text style={styles.detailText}>
          <Text style={styles.detailLabel}>الهاتف: </Text>
          {appointment.phoneNumber}
        </Text>
      </View>
    </View>
  );

  const renderBoardingServiceCard = (service: BoardingService) => (
    <View key={service.id} style={styles.appointmentCard}>
      <View style={styles.appointmentHeader}>
        <Text style={styles.petName}>{service.petName}</Text>
        <View style={[styles.statusBadge, { backgroundColor: getStatusColor(service.status) }]}>
          <Text style={styles.statusText}>{getStatusText(service.status)}</Text>
        </View>
      </View>
      
      <View style={styles.appointmentDetails}>
        <Text style={styles.detailText}>
          <Text style={styles.detailLabel}>المالك: </Text>
          {service.ownerName}
        </Text>
        <Text style={styles.detailText}>
          <Text style={styles.detailLabel}>نوع الحيوان: </Text>
          {service.petType}
        </Text>
        <Text style={styles.detailText}>
          <Text style={styles.detailLabel}>من: </Text>
          {service.startDate}
        </Text>
        <Text style={styles.detailText}>
          <Text style={styles.detailLabel}>إلى: </Text>
          {service.endDate}
        </Text>
        <Text style={styles.detailText}>
          <Text style={styles.detailLabel}>المبلغ: </Text>
          {service.totalAmount} ريال
        </Text>
        <Text style={styles.detailText}>
          <Text style={styles.detailLabel}>الهاتف: </Text>
          {service.ownerPhone}
        </Text>
        {service.specialInstructions && (
          <Text style={styles.detailText}>
            <Text style={styles.detailLabel}>ملاحظات: </Text>
            {service.specialInstructions}
          </Text>
        )}
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <View>
            <Text style={styles.welcomeText}>مرحباً،</Text>
            <Text style={styles.doctorName}>{doctorName}</Text>
            <Text style={styles.clinicName}>{clinicName}</Text>
          </View>
          <View style={styles.headerButtons}>
            <TouchableOpacity onPress={onEditProfile} style={styles.profileButton}>
              <Text style={styles.profileButtonText}>⚙️</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={onLogout} style={styles.logoutButton}>
              <Text style={styles.logoutButtonText}>🚪</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* Notification Display */}
      {notification && (
        <View style={styles.notificationContainer}>
          <Text style={styles.notificationText}>{notification}</Text>
        </View>
      )}

      <View style={styles.statsContainer}>
        <View style={styles.statItem}>
          <Text style={styles.statNumber}>
            {selectedTab === 'appointments' ? appointments.length : boardingServices.length}
          </Text>
          <Text style={styles.statLabel}>
            {selectedTab === 'appointments' ? 'إجمالي المواعيد' : 'إجمالي خدمات المبيت'}
          </Text>
        </View>
        <View style={styles.statItem}>
          <Text style={styles.statNumber}>
            {selectedTab === 'appointments' 
              ? appointments.filter(a => a.status === 'pending').length
              : boardingServices.filter(s => s.status === 'pending').length
            }
          </Text>
          <Text style={styles.statLabel}>في الانتظار</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={styles.statNumber}>
            {selectedTab === 'appointments' 
              ? appointments.filter(a => a.status === 'confirmed').length
              : boardingServices.filter(s => s.status === 'confirmed').length
            }
          </Text>
          <Text style={styles.statLabel}>مؤكدة</Text>
        </View>
      </View>

      {/* Tabs */}
      <View style={styles.tabsContainer}>
        <TouchableOpacity
          style={[
            styles.tabButton,
            selectedTab === 'appointments' && styles.activeTabButton,
          ]}
          onPress={() => setSelectedTab('appointments')}
        >
          <Text style={[
            styles.tabButtonText,
            selectedTab === 'appointments' && styles.activeTabButtonText,
          ]}>
            المواعيد الطبية
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.tabButton,
            selectedTab === 'boarding' && styles.activeTabButton,
          ]}
          onPress={() => setSelectedTab('boarding')}
        >
          <Text style={[
            styles.tabButtonText,
            selectedTab === 'boarding' && styles.activeTabButtonText,
          ]}>
            خدمات المبيت
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.filtersContainer}>
        <TouchableOpacity
          style={[
            styles.filterButton,
            selectedFilter === 'all' && styles.activeFilterButton,
          ]}
          onPress={() => setSelectedFilter('all')}
        >
          <Text style={[
            styles.filterButtonText,
            selectedFilter === 'all' && styles.activeFilterButtonText,
          ]}>
            الكل
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.filterButton,
            selectedFilter === 'pending' && styles.activeFilterButton,
          ]}
          onPress={() => setSelectedFilter('pending')}
        >
          <Text style={[
            styles.filterButtonText,
            selectedFilter === 'pending' && styles.activeFilterButtonText,
          ]}>
            في الانتظار
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.filterButton,
            selectedFilter === 'confirmed' && styles.activeFilterButton,
          ]}
          onPress={() => setSelectedFilter('confirmed')}
        >
          <Text style={[
            styles.filterButtonText,
            selectedFilter === 'confirmed' && styles.activeFilterButtonText,
          ]}>
            مؤكدة
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.appointmentsList}
        contentContainerStyle={styles.appointmentsContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        showsVerticalScrollIndicator={false}
      >
        {selectedTab === 'appointments' ? (
          filteredAppointments.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyStateText}>لا توجد مواعيد طبية</Text>
              <Text style={styles.emptyStateSubtext}>
                سيتم عرض المواعيد هنا عند وصولها
              </Text>
            </View>
          ) : (
            filteredAppointments.map(renderAppointmentCard)
          )
        ) : (
          boardingServices.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyStateText}>لا توجد خدمات مبيت</Text>
              <Text style={styles.emptyStateSubtext}>
                سيتم عرض خدمات المبيت هنا عند وصولها
              </Text>
            </View>
          ) : (
            boardingServices.map(renderBoardingServiceCard)
          )
        )}
      </ScrollView>

      <TouchableOpacity onPress={onLogout} style={styles.logoutButton}>
        <Text style={styles.logoutButtonText}>تسجيل الخروج</Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    backgroundColor: COLORS.surface,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.lg,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  welcomeText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
  },
  doctorName: {
    fontSize: FONT_SIZES.xl,
    fontWeight: 'bold',
    color: COLORS.text,
    marginBottom: SPACING.xs,
  },
  clinicName: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
  },
  headerButtons: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  profileButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileButtonText: {
    fontSize: FONT_SIZES.lg,
  },
  logoutButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.error,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoutButtonText: {
    fontSize: FONT_SIZES.lg,
  },
  statsContainer: {
    flexDirection: 'row',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.lg,
    backgroundColor: COLORS.secondary,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statNumber: {
    fontSize: FONT_SIZES.xxl,
    fontWeight: 'bold',
    color: COLORS.primary,
    marginBottom: SPACING.xs,
  },
  statLabel: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  filtersContainer: {
    flexDirection: 'row',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    backgroundColor: COLORS.surface,
  },
  filterButton: {
    flex: 1,
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.md,
    marginHorizontal: SPACING.xs,
    borderRadius: 20,
    backgroundColor: COLORS.secondary,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
  },
  activeFilterButton: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  filterButtonText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.text,
    fontWeight: '500',
  },
  activeFilterButtonText: {
    color: COLORS.secondary,
  },
  tabsContainer: {
    flexDirection: 'row',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  tabButton: {
    flex: 1,
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.lg,
    marginHorizontal: SPACING.xs,
    borderRadius: 8,
    backgroundColor: COLORS.secondary,
    alignItems: 'center',
  },
  activeTabButton: {
    backgroundColor: COLORS.primary,
  },
  tabButtonText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.text,
    fontWeight: '600',
  },
  activeTabButtonText: {
    color: COLORS.secondary,
  },
  appointmentsList: {
    flex: 1,
  },
  appointmentsContent: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
  },
  appointmentCard: {
    backgroundColor: COLORS.secondary,
    borderRadius: 12,
    padding: SPACING.lg,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  appointmentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  petName: {
    fontSize: FONT_SIZES.lg,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  statusBadge: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: 12,
  },
  statusText: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.secondary,
    fontWeight: '600',
  },
  appointmentDetails: {
    gap: SPACING.xs,
  },
  detailText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.text,
    lineHeight: 20,
  },
  detailLabel: {
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: SPACING.xxl,
  },
  emptyStateText: {
    fontSize: FONT_SIZES.lg,
    color: COLORS.textSecondary,
    marginBottom: SPACING.sm,
  },
  emptyStateSubtext: {
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  logoutButton: {
    margin: SPACING.lg,
    paddingVertical: SPACING.sm,
    alignItems: 'center',
  },
  logoutButtonText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.error,
    fontWeight: '500',
  },
  notificationContainer: {
    backgroundColor: COLORS.success,
    marginHorizontal: SPACING.lg,
    marginVertical: SPACING.sm,
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.md,
    borderRadius: 8,
    alignItems: 'center',
  },
  notificationText: {
    color: COLORS.secondary,
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
  },
});

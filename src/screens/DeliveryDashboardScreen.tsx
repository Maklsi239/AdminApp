import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  Alert,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { deliveryService, Delivery, DeliveryPerson } from '../services/deliveryService';
import { supabase } from '../lib/supabase';

interface DeliveryDashboardScreenProps {
  deliveryPerson: DeliveryPerson;
  onNavigateToDetails: (delivery: Delivery) => void;
  onLogout: () => void;
}

export const DeliveryDashboardScreen: React.FC<DeliveryDashboardScreenProps> = ({
  deliveryPerson,
  onNavigateToDetails,
  onLogout,
}) => {
  const [deliveries, setDeliveries] = useState<Delivery[]>([]);
  const [deliveryRequests, setDeliveryRequests] = useState<Delivery[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedTab, setSelectedTab] = useState<'requests' | 'deliveries'>('requests');

  useEffect(() => {
    loadDeliveries();
    
    // Set up real-time subscription for delivery requests
    const subscription = supabase
      .channel('delivery_requests')
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'deliveries',
        filter: `delivery_person_id=eq.${deliveryPerson.id}`
      }, (payload) => {
        console.log('🚚 Real-time delivery update:', payload);
        loadDeliveries(); // Refresh the data
      })
      .subscribe();

    return () => {
      subscription.unsubscribe();
    };
  }, [deliveryPerson.id]);

  const loadDeliveries = async () => {
    setLoading(true);
    try {
      console.log('🚚 Loading data for:', deliveryPerson.name);
      
      // Load both delivery requests and assigned deliveries
      const [requestsData, deliveriesData] = await Promise.all([
        deliveryService.getDeliveryRequests(deliveryPerson.id),
        deliveryService.getAssignedDeliveries(deliveryPerson.id)
      ]);
      
      console.log('✅ Loaded requests:', requestsData.length);
      console.log('✅ Loaded deliveries:', deliveriesData.length);
      
      setDeliveryRequests(requestsData);
      setDeliveries(deliveriesData);
    } catch (error) {
      console.error('❌ Error loading data:', error);
      Alert.alert('خطأ', 'فشل في تحميل البيانات');
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadDeliveries();
    setRefreshing(false);
  };

  const handleAcceptDelivery = async (deliveryId: string) => {
    try {
      const success = await deliveryService.acceptDelivery(deliveryId, deliveryPerson.id);
      if (success) {
        Alert.alert('تم القبول', 'تم قبول طلب التوصيل بنجاح');
        loadDeliveries(); // Refresh the data
      } else {
        Alert.alert('خطأ', 'فشل في قبول طلب التوصيل');
      }
    } catch (error) {
      console.error('❌ Error accepting delivery:', error);
      Alert.alert('خطأ', 'حدث خطأ أثناء قبول طلب التوصيل');
    }
  };

  const handleRejectDelivery = async (deliveryId: string) => {
    Alert.alert(
      'رفض طلب التوصيل',
      'هل أنت متأكد من رفض هذا الطلب؟',
      [
        { text: 'إلغاء', style: 'cancel' },
        {
          text: 'رفض',
          style: 'destructive',
          onPress: async () => {
            try {
              const success = await deliveryService.rejectDelivery(deliveryId, deliveryPerson.id, 'رفض من قبل موظف التوصيل');
              if (success) {
                Alert.alert('تم الرفض', 'تم رفض طلب التوصيل');
                loadDeliveries(); // Refresh the data
              } else {
                Alert.alert('خطأ', 'فشل في رفض طلب التوصيل');
              }
            } catch (error) {
              console.error('❌ Error rejecting delivery:', error);
              Alert.alert('خطأ', 'حدث خطأ أثناء رفض طلب التوصيل');
            }
          }
        }
      ]
    );
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'assigned':
        return '#FFA500'; // Orange
      case 'pickup_scheduled':
        return '#007AFF'; // Blue
      case 'picked_up':
        return '#34C759'; // Green
      case 'in_transit':
        return '#5856D6'; // Purple
      default:
        return '#8E8E93'; // Gray
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'assigned':
        return 'مُعيّن';
      case 'pickup_scheduled':
        return 'مجدول للاستلام';
      case 'picked_up':
        return 'تم الاستلام';
      case 'in_transit':
        return 'في الطريق';
      default:
        return status;
    }
  };

  const renderDeliveryRequestCard = ({ item }: { item: Delivery }) => (
    <View style={styles.deliveryCard}>
      <View style={styles.cardHeader}>
        <View style={styles.customerInfo}>
          <Text style={styles.customerName}>{item.customerName || 'عميل'}</Text>
          <Text style={styles.petName}>{item.petName || 'حيوان أليف'}</Text>
        </View>
        <View style={[styles.statusBadge, { backgroundColor: '#FF6B6B' }]}>
          <Text style={styles.statusText}>طلب جديد</Text>
        </View>
      </View>

      <View style={styles.deliveryInfo}>
        <View style={styles.addressRow}>
          <Ionicons name="location-outline" size={16} color="#666" />
          <Text style={styles.addressText} numberOfLines={2}>
            من: {item.pickupAddress}
          </Text>
        </View>
        <View style={styles.addressRow}>
          <Ionicons name="flag-outline" size={16} color="#666" />
          <Text style={styles.addressText} numberOfLines={2}>
            إلى: {item.deliveryAddress}
          </Text>
        </View>
      </View>

      <View style={styles.cardFooter}>
        <Text style={styles.deliveryType}>
          {item.deliveryType === 'appointment' ? 'موعد طبي' : 
           item.deliveryType === 'boarding' ? 'خدمة مبيت' : 'طلب منتجات'}
        </Text>
      </View>

      <View style={styles.actionButtons}>
        <TouchableOpacity
          style={[styles.actionButton, styles.acceptButton]}
          onPress={() => handleAcceptDelivery(item.id)}
        >
          <Ionicons name="checkmark" size={20} color="white" />
          <Text style={styles.actionButtonText}>قبول</Text>
        </TouchableOpacity>
        
        <TouchableOpacity
          style={[styles.actionButton, styles.rejectButton]}
          onPress={() => handleRejectDelivery(item.id)}
        >
          <Ionicons name="close" size={20} color="white" />
          <Text style={styles.actionButtonText}>رفض</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  const renderDeliveryCard = ({ item }: { item: Delivery }) => (
    <TouchableOpacity
      style={styles.deliveryCard}
      onPress={() => onNavigateToDetails(item)}
    >
      <View style={styles.cardHeader}>
        <View style={styles.customerInfo}>
          <Text style={styles.customerName}>{item.customerName || 'عميل'}</Text>
          <Text style={styles.petName}>{item.petName || 'حيوان أليف'}</Text>
        </View>
        <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status) }]}>
          <Text style={styles.statusText}>{getStatusText(item.status)}</Text>
        </View>
      </View>

      <View style={styles.deliveryInfo}>
        <View style={styles.addressRow}>
          <Ionicons name="location-outline" size={16} color="#666" />
          <Text style={styles.addressText} numberOfLines={2}>
            من: {item.pickupAddress}
          </Text>
        </View>
        <View style={styles.addressRow}>
          <Ionicons name="flag-outline" size={16} color="#666" />
          <Text style={styles.addressText} numberOfLines={2}>
            إلى: {item.deliveryAddress}
          </Text>
        </View>
      </View>

      <View style={styles.cardFooter}>
        <Text style={styles.deliveryType}>
          {item.deliveryType === 'appointment' ? 'موعد طبي' : 
           item.deliveryType === 'boarding' ? 'خدمة مبيت' : 'طلب منتجات'}
        </Text>
        <Ionicons name="chevron-forward" size={20} color="#666" />
      </View>
    </TouchableOpacity>
  );

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <Ionicons name="bicycle-outline" size={64} color="#ccc" />
      <Text style={styles.emptyTitle}>لا توجد طلبات</Text>
      <Text style={styles.emptySubtitle}>
        لم يتم تعيين أي طلبات لك بعد
      </Text>
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerInfo}>
          <Text style={styles.welcomeText}>مرحباً، {deliveryPerson.name}</Text>
          <Text style={styles.vehicleText}>
            {deliveryPerson.vehicleType} - {deliveryPerson.vehicleNumber}
          </Text>
        </View>
        <View style={styles.headerButtons}>
          <TouchableOpacity style={styles.refreshButton} onPress={onRefresh}>
            <Ionicons name="refresh" size={24} color="#007AFF" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.logoutButton} onPress={onLogout}>
            <Ionicons name="log-out-outline" size={24} color="#FF4444" />
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.statsContainer}>
        <View style={styles.statCard}>
          <Text style={styles.statNumber}>{deliveryRequests.length}</Text>
          <Text style={styles.statLabel}>طلبات جديدة</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statNumber}>
            {deliveries.filter(d => d.status === 'in_transit').length}
          </Text>
          <Text style={styles.statLabel}>في الطريق</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statNumber}>
            {deliveries.filter(d => d.status === 'picked_up').length}
          </Text>
          <Text style={styles.statLabel}>تم الاستلام</Text>
        </View>
      </View>

      {/* Tab Selector */}
      <View style={styles.tabContainer}>
        <TouchableOpacity
          style={[styles.tab, selectedTab === 'requests' && styles.activeTab]}
          onPress={() => setSelectedTab('requests')}
        >
          <Text style={[styles.tabText, selectedTab === 'requests' && styles.activeTabText]}>
            طلبات جديدة ({deliveryRequests.length})
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, selectedTab === 'deliveries' && styles.activeTab]}
          onPress={() => setSelectedTab('deliveries')}
        >
          <Text style={[styles.tabText, selectedTab === 'deliveries' && styles.activeTabText]}>
            طلباتي ({deliveries.length})
          </Text>
        </TouchableOpacity>
      </View>
      
      <FlatList
        data={selectedTab === 'requests' ? deliveryRequests : deliveries}
        renderItem={selectedTab === 'requests' ? renderDeliveryRequestCard : renderDeliveryCard}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContainer}
        ListEmptyComponent={renderEmptyState}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  headerInfo: {
    flex: 1,
  },
  welcomeText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  vehicleText: {
    fontSize: 14,
    color: '#666',
    marginTop: 4,
  },
  headerButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  refreshButton: {
    padding: 8,
  },
  logoutButton: {
    padding: 8,
  },
  statsContainer: {
    flexDirection: 'row',
    padding: 20,
    backgroundColor: 'white',
    marginBottom: 10,
  },
  statCard: {
    flex: 1,
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    marginHorizontal: 4,
  },
  statNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#007AFF',
  },
  statLabel: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginHorizontal: 20,
    marginBottom: 16,
  },
  listContainer: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  deliveryCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  customerInfo: {
    flex: 1,
  },
  customerName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  petName: {
    fontSize: 14,
    color: '#666',
    marginTop: 2,
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
    color: 'white',
  },
  deliveryInfo: {
    marginBottom: 12,
  },
  addressRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  addressText: {
    fontSize: 14,
    color: '#666',
    marginLeft: 8,
    flex: 1,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  deliveryType: {
    fontSize: 12,
    color: '#007AFF',
    fontWeight: '600',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 16,
  },
  emptySubtitle: {
    fontSize: 14,
    color: '#666',
    marginTop: 8,
    textAlign: 'center',
  },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: 'white',
    marginHorizontal: 20,
    marginBottom: 16,
    borderRadius: 12,
    padding: 4,
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  activeTab: {
    backgroundColor: '#007AFF',
  },
  tabText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
  },
  activeTabText: {
    color: 'white',
  },
  actionButtons: {
    flexDirection: 'row',
    marginTop: 12,
    gap: 12,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
  },
  acceptButton: {
    backgroundColor: '#34C759',
  },
  rejectButton: {
    backgroundColor: '#FF3B30',
  },
  actionButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 8,
  },
});

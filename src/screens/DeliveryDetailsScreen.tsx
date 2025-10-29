import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { deliveryService, Delivery, DeliveryTracking } from '../services/deliveryService';
import PhotoCapture from '../components/PhotoCapture';

interface DeliveryDetailsScreenProps {
  delivery: Delivery;
  onBack: () => void;
}

export const DeliveryDetailsScreen: React.FC<DeliveryDetailsScreenProps> = ({
  delivery,
  onBack,
}) => {
  const [loading, setLoading] = useState(false);
  const [trackingHistory, setTrackingHistory] = useState<DeliveryTracking[]>([]);
  const [showPhotoCapture, setShowPhotoCapture] = useState(false);
  const [photoType, setPhotoType] = useState<'pickup' | 'dropoff'>('pickup');
  const [photoRecordings, setPhotoRecordings] = useState<any[]>([]);

  useEffect(() => {
    loadTrackingHistory();
    loadPhotoRecordings();
  }, [delivery.id]);

  const loadTrackingHistory = async () => {
    try {
      const history = await deliveryService.getDeliveryTracking(delivery.id);
      setTrackingHistory(history);
    } catch (error) {
      console.error('❌ Error loading tracking history:', error);
    }
  };

  const loadPhotoRecordings = async () => {
    try {
      const recordings = await deliveryService.getPhotoRecordings(delivery.id);
      setPhotoRecordings(recordings);
    } catch (error) {
      console.error('❌ Error loading photo recordings:', error);
    }
  };

  const handleCapturePhotos = (type: 'pickup' | 'dropoff') => {
    setPhotoType(type);
    setShowPhotoCapture(true);
  };

  const handlePhotosCaptured = (photoUrls: string[]) => {
    console.log('✅ Photos captured:', photoUrls);
    loadPhotoRecordings(); // Reload photo recordings
    setShowPhotoCapture(false);
  };

  const updateStatus = async (newStatus: string) => {
    setLoading(true);
    try {
      const success = await deliveryService.updateDeliveryStatus(delivery.id, newStatus);
      if (success) {
        Alert.alert('نجح', 'تم تحديث الحالة بنجاح');
        onBack(); // Go back to refresh the list
      } else {
        Alert.alert('خطأ', 'فشل في تحديث الحالة');
      }
    } catch (error) {
      console.error('❌ Error updating status:', error);
      Alert.alert('خطأ', 'حدث خطأ أثناء تحديث الحالة');
    } finally {
      setLoading(false);
    }
  };

  const startVideoRecording = (type: 'pickup' | 'dropoff') => {
    setVideoType(type);
    setShowCamera(true);
  };

  const stopVideoRecording = async () => {
    if (cameraRef) {
      setRecording(false);
      try {
        const video = await cameraRef.stopRecording();
        await uploadVideo(video.uri);
        setShowCamera(false);
      } catch (error) {
        console.error('❌ Error stopping recording:', error);
        Alert.alert('خطأ', 'فشل في إيقاف التسجيل');
      }
    }
  };

  const uploadVideo = async (videoUri: string) => {
    setLoading(true);
    try {
      let videoUrl: string | null = null;
      
      if (videoType === 'pickup') {
        videoUrl = await deliveryService.uploadPickupVideo(delivery.id, videoUri);
      } else {
        videoUrl = await deliveryService.uploadDropoffVideo(delivery.id, videoUri);
      }

      if (videoUrl) {
        Alert.alert('نجح', 'تم رفع الفيديو بنجاح');
      } else {
        Alert.alert('خطأ', 'فشل في رفع الفيديو');
      }
    } catch (error) {
      console.error('❌ Error uploading video:', error);
      Alert.alert('خطأ', 'حدث خطأ أثناء رفع الفيديو');
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'assigned':
        return '#FFA500';
      case 'pickup_scheduled':
        return '#007AFF';
      case 'picked_up':
        return '#34C759';
      case 'in_transit':
        return '#5856D6';
      case 'delivered':
        return '#30D158';
      default:
        return '#8E8E93';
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
      case 'delivered':
        return 'تم التسليم';
      default:
        return status;
    }
  };

  const getNextStatus = (currentStatus: string) => {
    switch (currentStatus) {
      case 'assigned':
        return { status: 'pickup_scheduled', text: 'جدولة الاستلام' };
      case 'pickup_scheduled':
        return { status: 'picked_up', text: 'تأكيد الاستلام' };
      case 'picked_up':
        return { status: 'in_transit', text: 'بدء التوصيل' };
      case 'in_transit':
        return { status: 'delivered', text: 'تأكيد التسليم' };
      default:
        return null;
    }
  };

  const nextAction = getNextStatus(delivery.status);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={onBack}>
          <Ionicons name="arrow-back" size={24} color="#333" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>تفاصيل الطلب</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView style={styles.content}>
        {/* Customer Info */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>معلومات العميل</Text>
          <View style={styles.infoRow}>
            <Ionicons name="person-outline" size={20} color="#666" />
            <Text style={styles.infoText}>{delivery.customerName}</Text>
          </View>
          <View style={styles.infoRow}>
            <Ionicons name="paw-outline" size={20} color="#666" />
            <Text style={styles.infoText}>{delivery.petName}</Text>
          </View>
        </View>

        {/* Status */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>الحالة الحالية</Text>
          <View style={[styles.statusBadge, { backgroundColor: getStatusColor(delivery.status) }]}>
            <Text style={styles.statusText}>{getStatusText(delivery.status)}</Text>
          </View>
        </View>

        {/* Addresses */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>العناوين</Text>
          <View style={styles.addressCard}>
            <View style={styles.addressHeader}>
              <Ionicons name="location-outline" size={20} color="#007AFF" />
              <Text style={styles.addressTitle}>عنوان الاستلام</Text>
            </View>
            <Text style={styles.addressText}>{delivery.pickupAddress}</Text>
          </View>
          
          <View style={styles.addressCard}>
            <View style={styles.addressHeader}>
              <Ionicons name="flag-outline" size={20} color="#34C759" />
              <Text style={styles.addressTitle}>عنوان التسليم</Text>
            </View>
            <Text style={styles.addressText}>{delivery.deliveryAddress}</Text>
          </View>
        </View>

        {/* Photos */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>الصور</Text>
          
          {/* Photo Recordings List */}
          {photoRecordings.length > 0 && (
            <View style={styles.photoRecordingsList}>
              {photoRecordings.map((recording, index) => (
                <View key={recording.id} style={styles.photoRecordingItem}>
                  <Ionicons 
                    name={recording.photo_type === 'pickup' ? "arrow-down-circle" : "arrow-up-circle"} 
                    size={20} 
                    color="#007AFF" 
                  />
                  <View style={styles.photoRecordingInfo}>
                    <Text style={styles.photoRecordingType}>
                      {recording.photo_type === 'pickup' ? 'صورة الاستلام' : 'صورة التسليم'} - صورة {recording.photo_number}
                    </Text>
                    <Text style={styles.photoRecordingTime}>
                      {new Date(recording.recorded_at).toLocaleString('ar-SA')}
                    </Text>
                    <Text style={styles.photoRecordingNumber}>
                      حجم الملف: {(recording.file_size / 1024).toFixed(1)} KB
                    </Text>
                  </View>
                  <Ionicons name="checkmark-circle" size={20} color="#34C759" />
                </View>
              ))}
            </View>
          )}
          
          <View style={styles.photoButtons}>
            <TouchableOpacity
              style={[styles.photoButton, photoRecordings.some(p => p.photo_type === 'pickup') && styles.photoButtonCompleted]}
              onPress={() => handleCapturePhotos('pickup')}
            >
              <Ionicons 
                name={photoRecordings.some(p => p.photo_type === 'pickup') ? "checkmark-circle" : "camera"} 
                size={24} 
                color={photoRecordings.some(p => p.photo_type === 'pickup') ? "#34C759" : "#007AFF"} 
              />
              <Text style={styles.photoButtonText}>
                {photoRecordings.some(p => p.photo_type === 'pickup') ? 'تم تصوير الاستلام' : 'تصوير الاستلام'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.photoButton, photoRecordings.some(p => p.photo_type === 'dropoff') && styles.photoButtonCompleted]}
              onPress={() => handleCapturePhotos('dropoff')}
            >
              <Ionicons 
                name={photoRecordings.some(p => p.photo_type === 'dropoff') ? "checkmark-circle" : "camera"} 
                size={24} 
                color={photoRecordings.some(p => p.photo_type === 'dropoff') ? "#34C759" : "#007AFF"} 
              />
              <Text style={styles.photoButtonText}>
                {photoRecordings.some(p => p.photo_type === 'dropoff') ? 'تم تصوير التسليم' : 'تصوير التسليم'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Tracking History */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>سجل التتبع</Text>
          {trackingHistory.map((track, index) => (
            <View key={track.id} style={styles.trackingItem}>
              <View style={styles.trackingDot} />
              <View style={styles.trackingContent}>
                <Text style={styles.trackingStatus}>{getStatusText(track.status)}</Text>
                <Text style={styles.trackingTime}>
                  {new Date(track.timestamp).toLocaleString('ar-SA')}
                </Text>
                {track.notes && (
                  <Text style={styles.trackingNotes}>{track.notes}</Text>
                )}
              </View>
            </View>
          ))}
        </View>
      </ScrollView>

      {/* Action Button */}
      {nextAction && (
        <View style={styles.actionContainer}>
          <TouchableOpacity
            style={[styles.actionButton, loading && styles.actionButtonDisabled]}
            onPress={() => updateStatus(nextAction.status)}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="white" />
            ) : (
              <>
                <Ionicons name="checkmark-circle" size={20} color="white" />
                <Text style={styles.actionButtonText}>{nextAction.text}</Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      )}

      {/* Photo Capture Modal */}
      <PhotoCapture
        visible={showPhotoCapture}
        onClose={() => setShowPhotoCapture(false)}
        onPhotosCaptured={handlePhotosCaptured}
        deliveryId={delivery.id}
        captureType={photoType}
        deliveryPersonName={delivery.deliveryPersonName || 'موظف التوصيل'}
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
    alignItems: 'center',
    padding: 16,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    flex: 1,
    textAlign: 'center',
  },
  placeholder: {
    width: 40,
  },
  content: {
    flex: 1,
    padding: 16,
  },
  section: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 12,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  infoText: {
    fontSize: 14,
    color: '#333',
    marginLeft: 12,
  },
  statusBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  statusText: {
    fontSize: 14,
    fontWeight: '600',
    color: 'white',
  },
  addressCard: {
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
  },
  addressHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  addressTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginLeft: 8,
  },
  addressText: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
  },
  photoButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  photoButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    backgroundColor: '#f0f0f0',
    borderRadius: 8,
    marginHorizontal: 4,
  },
  photoButtonCompleted: {
    backgroundColor: '#e8f5e8',
  },
  photoButtonText: {
    fontSize: 12,
    color: '#333',
    marginLeft: 8,
    textAlign: 'center',
  },
  trackingItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  trackingDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#007AFF',
    marginTop: 6,
    marginRight: 12,
  },
  trackingContent: {
    flex: 1,
  },
  trackingStatus: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
  },
  trackingTime: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
  },
  trackingNotes: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
    fontStyle: 'italic',
  },
  actionContainer: {
    padding: 16,
    backgroundColor: 'white',
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#007AFF',
    padding: 16,
    borderRadius: 12,
  },
  actionButtonDisabled: {
    backgroundColor: '#ccc',
  },
  actionButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: 'white',
    marginLeft: 8,
  },
  photoRecordingsList: {
    marginBottom: 16,
  },
  photoRecordingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8f9fa',
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  photoRecordingInfo: {
    flex: 1,
    marginLeft: 12,
  },
  photoRecordingType: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 2,
  },
  photoRecordingTime: {
    fontSize: 12,
    color: '#666',
    marginBottom: 2,
  },
  photoRecordingNumber: {
    fontSize: 12,
    color: '#007AFF',
    fontWeight: '500',
  },
});


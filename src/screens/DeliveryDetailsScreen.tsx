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
import { Camera } from 'expo-camera';
import { Video } from 'expo-av';
import { deliveryService, Delivery, DeliveryTracking } from '../services/deliveryService';
import VideoRecorder from '../components/VideoRecorder';

interface DeliveryDetailsScreenProps {
  delivery: Delivery;
  onBack: () => void;
}

export const DeliveryDetailsScreen: React.FC<DeliveryDetailsScreenProps> = ({
  delivery,
  onBack,
}) => {
  const [loading, setLoading] = useState(false);
  const [recording, setRecording] = useState(false);
  const [cameraRef, setCameraRef] = useState<Camera | null>(null);
  const [showCamera, setShowCamera] = useState(false);
  const [videoType, setVideoType] = useState<'pickup' | 'dropoff'>('pickup');
  const [trackingHistory, setTrackingHistory] = useState<DeliveryTracking[]>([]);
  const [showVideoRecorder, setShowVideoRecorder] = useState(false);
  const [videoRecordings, setVideoRecordings] = useState<any[]>([]);

  useEffect(() => {
    loadTrackingHistory();
    loadVideoRecordings();
  }, [delivery.id]);

  const loadTrackingHistory = async () => {
    try {
      const history = await deliveryService.getDeliveryTracking(delivery.id);
      setTrackingHistory(history);
    } catch (error) {
      console.error('❌ Error loading tracking history:', error);
    }
  };

  const loadVideoRecordings = async () => {
    try {
      const recordings = await deliveryService.getVideoRecordings(delivery.id);
      setVideoRecordings(recordings);
    } catch (error) {
      console.error('❌ Error loading video recordings:', error);
    }
  };

  const handleRecordVideo = (type: 'pickup' | 'dropoff') => {
    setVideoType(type);
    setShowVideoRecorder(true);
  };

  const handleVideoRecorded = (videoUrl: string) => {
    console.log('✅ Video recorded:', videoUrl);
    loadVideoRecordings(); // Reload video recordings
    setShowVideoRecorder(false);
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

  if (showCamera) {
    return (
      <View style={styles.cameraContainer}>
        <Camera
          style={styles.camera}
          type={Camera.Constants.Type.back}
          ref={(ref) => setCameraRef(ref)}
        >
          <View style={styles.cameraOverlay}>
            <View style={styles.cameraHeader}>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={() => setShowCamera(false)}
              >
                <Ionicons name="close" size={24} color="white" />
              </TouchableOpacity>
              <Text style={styles.cameraTitle}>
                {videoType === 'pickup' ? 'تسجيل استلام الحيوان' : 'تسجيل تسليم الحيوان'}
              </Text>
            </View>
            
            <View style={styles.cameraFooter}>
              <TouchableOpacity
                style={[styles.recordButton, recording && styles.recordingButton]}
                onPress={recording ? stopVideoRecording : () => {
                  setRecording(true);
                  cameraRef?.recordAsync({ maxDuration: 30 });
                }}
              >
                <Ionicons 
                  name={recording ? "stop" : "videocam"} 
                  size={32} 
                  color="white" 
                />
              </TouchableOpacity>
              <Text style={styles.recordText}>
                {recording ? 'إيقاف التسجيل' : 'بدء التسجيل (30 ثانية)'}
              </Text>
            </View>
          </View>
        </Camera>
      </View>
    );
  }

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

        {/* Videos */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>الفيديوهات</Text>
          
          {/* Video Recordings List */}
          {videoRecordings.length > 0 && (
            <View style={styles.videoRecordingsList}>
              {videoRecordings.map((recording, index) => (
                <View key={recording.id} style={styles.videoRecordingItem}>
                  <Ionicons 
                    name={recording.recording_type === 'pickup' ? "arrow-down-circle" : "arrow-up-circle"} 
                    size={20} 
                    color="#007AFF" 
                  />
                  <View style={styles.videoRecordingInfo}>
                    <Text style={styles.videoRecordingType}>
                      {recording.recording_type === 'pickup' ? 'فيديو الاستلام' : 'فيديو التسليم'}
                    </Text>
                    <Text style={styles.videoRecordingTime}>
                      {new Date(recording.recorded_at).toLocaleString('ar-SA')}
                    </Text>
                    {recording.video_duration && (
                      <Text style={styles.videoRecordingDuration}>
                        المدة: {Math.floor(recording.video_duration / 60)}:{(recording.video_duration % 60).toString().padStart(2, '0')}
                      </Text>
                    )}
                  </View>
                  <Ionicons name="checkmark-circle" size={20} color="#34C759" />
                </View>
              ))}
            </View>
          )}
          
          <View style={styles.videoButtons}>
            <TouchableOpacity
              style={[styles.videoButton, delivery.pickupVideoUrl && styles.videoButtonCompleted]}
              onPress={() => handleRecordVideo('pickup')}
            >
              <Ionicons 
                name={delivery.pickupVideoUrl ? "checkmark-circle" : "videocam"} 
                size={24} 
                color={delivery.pickupVideoUrl ? "#34C759" : "#007AFF"} 
              />
              <Text style={styles.videoButtonText}>
                {delivery.pickupVideoUrl ? 'تم تسجيل الاستلام' : 'تسجيل الاستلام'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.videoButton, delivery.dropoffVideoUrl && styles.videoButtonCompleted]}
              onPress={() => handleRecordVideo('dropoff')}
            >
              <Ionicons 
                name={delivery.dropoffVideoUrl ? "checkmark-circle" : "videocam"} 
                size={24} 
                color={delivery.dropoffVideoUrl ? "#34C759" : "#007AFF"} 
              />
              <Text style={styles.videoButtonText}>
                {delivery.dropoffVideoUrl ? 'تم تسجيل التسليم' : 'تسجيل التسليم'}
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

      {/* Video Recorder Modal */}
      <VideoRecorder
        visible={showVideoRecorder}
        onClose={() => setShowVideoRecorder(false)}
        onVideoRecorded={handleVideoRecorded}
        deliveryId={delivery.id}
        recordingType={videoType}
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
  videoButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  videoButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    backgroundColor: '#f0f0f0',
    borderRadius: 8,
    marginHorizontal: 4,
  },
  videoButtonCompleted: {
    backgroundColor: '#e8f5e8',
  },
  videoButtonText: {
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
  cameraContainer: {
    flex: 1,
    backgroundColor: 'black',
  },
  camera: {
    flex: 1,
  },
  cameraOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.3)',
  },
  cameraHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
    paddingTop: 50,
  },
  cancelButton: {
    padding: 8,
  },
  cameraTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: 'white',
    flex: 1,
    textAlign: 'center',
    marginRight: 40,
  },
  cameraFooter: {
    position: 'absolute',
    bottom: 50,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  recordButton: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#FF3B30',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  recordingButton: {
    backgroundColor: '#FF9500',
  },
  recordText: {
    fontSize: 14,
    color: 'white',
    textAlign: 'center',
  },
  videoRecordingsList: {
    marginBottom: 16,
  },
  videoRecordingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8f9fa',
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  videoRecordingInfo: {
    flex: 1,
    marginLeft: 12,
  },
  videoRecordingType: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 2,
  },
  videoRecordingTime: {
    fontSize: 12,
    color: '#666',
    marginBottom: 2,
  },
  videoRecordingDuration: {
    fontSize: 12,
    color: '#007AFF',
    fontWeight: '500',
  },
});


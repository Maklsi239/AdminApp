import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Modal,
  Dimensions,
  ActivityIndicator,
} from 'react-native';
import { Camera, CameraType, CameraView } from 'expo-camera';
import { Video } from 'expo-av';
import { Ionicons } from '@expo/vector-icons';
import { deliveryService } from '../services/deliveryService';

const { width, height } = Dimensions.get('window');

interface VideoRecorderProps {
  visible: boolean;
  onClose: () => void;
  onVideoRecorded: (videoUrl: string) => void;
  deliveryId: string;
  recordingType: 'pickup' | 'dropoff';
  deliveryPersonName: string;
}

const VideoRecorder: React.FC<VideoRecorderProps> = ({
  visible,
  onClose,
  onVideoRecorded,
  deliveryId,
  recordingType,
  deliveryPersonName,
}) => {
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingDuration, setRecordingDuration] = useState(0);
  const [isUploading, setIsUploading] = useState(false);
  const [recordedVideoUri, setRecordedVideoUri] = useState<string | null>(null);
  const [showPreview, setShowPreview] = useState(false);
  
  const cameraRef = useRef<CameraView>(null);
  const recordingRef = useRef<any>(null);
  const durationInterval = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    getCameraPermissions();
  }, []);

  useEffect(() => {
    if (isRecording) {
      durationInterval.current = setInterval(() => {
        setRecordingDuration(prev => prev + 1);
      }, 1000);
    } else {
      if (durationInterval.current) {
        clearInterval(durationInterval.current);
        durationInterval.current = null;
      }
    }

    return () => {
      if (durationInterval.current) {
        clearInterval(durationInterval.current);
      }
    };
  }, [isRecording]);

  const getCameraPermissions = async () => {
    const { status } = await Camera.requestCameraPermissionsAsync();
    setHasPermission(status === 'granted');
  };

  const startRecording = async () => {
    if (!cameraRef.current) return;

    try {
      setIsRecording(true);
      setRecordingDuration(0);
      
      const videoRecordPromise = cameraRef.current.recordAsync({
        maxDuration: 30, // 30 seconds max
        quality: '720p',
      });

      recordingRef.current = videoRecordPromise;
      const result = await videoRecordPromise;
      
      if (result && result.uri) {
        setRecordedVideoUri(result.uri);
        setShowPreview(true);
      }
    } catch (error) {
      console.error('Error recording video:', error);
      Alert.alert('خطأ', 'حدث خطأ أثناء تسجيل الفيديو');
    } finally {
      setIsRecording(false);
    }
  };

  const stopRecording = () => {
    if (recordingRef.current) {
      recordingRef.current.stopRecording();
    }
  };

  const retakeVideo = () => {
    setRecordedVideoUri(null);
    setShowPreview(false);
    setRecordingDuration(0);
  };

  const uploadVideo = async () => {
    if (!recordedVideoUri) return;

    try {
      setIsUploading(true);
      
      // Create file name
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const fileName = `${deliveryId}_${recordingType}_${timestamp}.mp4`;
      
      // Convert URI to blob
      const response = await fetch(recordedVideoUri);
      const blob = await response.blob();
      
      // Upload to Supabase storage
      const videoUrl = await deliveryService.uploadVideo(blob, fileName);
      
      // Record video in database
      await deliveryService.recordVideo(
        deliveryId,
        recordingType,
        videoUrl,
        recordingDuration,
        blob.size
      );
      
      Alert.alert(
        'تم بنجاح',
        'تم تسجيل الفيديو وإرساله للعميل',
        [
          {
            text: 'موافق',
            onPress: () => {
              onVideoRecorded(videoUrl);
              onClose();
            }
          }
        ]
      );
      
    } catch (error) {
      console.error('Error uploading video:', error);
      Alert.alert('خطأ', 'حدث خطأ أثناء رفع الفيديو');
    } finally {
      setIsUploading(false);
    }
  };

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  if (hasPermission === null) {
    return (
      <Modal visible={visible} animationType="slide">
        <View style={styles.permissionContainer}>
          <Text style={styles.permissionText}>طلب إذن الكاميرا...</Text>
        </View>
      </Modal>
    );
  }

  if (hasPermission === false) {
    return (
      <Modal visible={visible} animationType="slide">
        <View style={styles.permissionContainer}>
          <Ionicons name="camera-off" size={64} color="#FF6B6B" />
          <Text style={styles.permissionText}>لا يمكن الوصول للكاميرا</Text>
          <Text style={styles.permissionSubtext}>
            يرجى السماح بالوصول للكاميرا لتسجيل الفيديو
          </Text>
          <TouchableOpacity style={styles.closeButton} onPress={onClose}>
            <Text style={styles.closeButtonText}>إغلاق</Text>
          </TouchableOpacity>
        </View>
      </Modal>
    );
  }

  return (
    <Modal visible={visible} animationType="slide">
      <View style={styles.container}>
        {!showPreview ? (
          <>
            {/* Camera View */}
            <CameraView
              ref={cameraRef}
              style={styles.camera}
              facing="back"
            >
              {/* Header */}
              <View style={styles.header}>
                <TouchableOpacity style={styles.closeButton} onPress={onClose}>
                  <Ionicons name="close" size={24} color="white" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>
                  {recordingType === 'pickup' ? 'تسجيل استلام الحيوان' : 'تسجيل تسليم الحيوان'}
                </Text>
                <View style={styles.placeholder} />
              </View>

              {/* Recording Info */}
              <View style={styles.recordingInfo}>
                <Text style={styles.recordingText}>
                  {recordingType === 'pickup' 
                    ? `استلام الحيوان من ${deliveryPersonName}` 
                    : `تسليم الحيوان إلى ${deliveryPersonName}`
                  }
                </Text>
                {isRecording && (
                  <View style={styles.recordingIndicator}>
                    <View style={styles.recordingDot} />
                    <Text style={styles.recordingDuration}>
                      {formatDuration(recordingDuration)}
                    </Text>
                  </View>
                )}
              </View>

              {/* Controls */}
              <View style={styles.controls}>
                <View style={styles.controlButtons}>
                  {!isRecording ? (
                    <TouchableOpacity style={styles.recordButton} onPress={startRecording}>
                      <View style={styles.recordButtonInner} />
                    </TouchableOpacity>
                  ) : (
                    <TouchableOpacity style={styles.stopButton} onPress={stopRecording}>
                      <View style={styles.stopButtonInner} />
                    </TouchableOpacity>
                  )}
                </View>
                
                <Text style={styles.instructionText}>
                  {isRecording ? 'اضغط للتوقف' : 'اضغط للتسجيل (30 ثانية كحد أقصى)'}
                </Text>
              </View>
            </CameraView>
          </>
        ) : (
          <>
            {/* Video Preview */}
            <View style={styles.previewContainer}>
              <View style={styles.previewHeader}>
                <TouchableOpacity style={styles.closeButton} onPress={onClose}>
                  <Ionicons name="close" size={24} color="white" />
                </TouchableOpacity>
                <Text style={styles.previewTitle}>معاينة الفيديو</Text>
                <View style={styles.placeholder} />
              </View>

              <Video
                source={{ uri: recordedVideoUri! }}
                style={styles.videoPreview}
                useNativeControls
                resizeMode="contain"
                shouldPlay
                isLooping
              />

              <View style={styles.previewControls}>
                <TouchableOpacity 
                  style={styles.retakeButton} 
                  onPress={retakeVideo}
                  disabled={isUploading}
                >
                  <Ionicons name="refresh" size={20} color="#FF6B6B" />
                  <Text style={styles.retakeButtonText}>إعادة التسجيل</Text>
                </TouchableOpacity>

                <TouchableOpacity 
                  style={[styles.uploadButton, isUploading && styles.uploadButtonDisabled]} 
                  onPress={uploadVideo}
                  disabled={isUploading}
                >
                  {isUploading ? (
                    <ActivityIndicator color="white" size="small" />
                  ) : (
                    <>
                      <Ionicons name="cloud-upload" size={20} color="white" />
                      <Text style={styles.uploadButtonText}>رفع الفيديو</Text>
                    </>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          </>
        )}
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'black',
  },
  permissionContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#1A1A2E',
    padding: 20,
  },
  permissionText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: 'white',
    textAlign: 'center',
    marginTop: 20,
  },
  permissionSubtext: {
    fontSize: 14,
    color: '#CCCCCC',
    textAlign: 'center',
    marginTop: 10,
    lineHeight: 20,
  },
  camera: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 50,
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: 'white',
    textAlign: 'center',
    flex: 1,
  },
  closeButton: {
    padding: 8,
  },
  placeholder: {
    width: 40,
  },
  recordingInfo: {
    position: 'absolute',
    top: 120,
    left: 20,
    right: 20,
    alignItems: 'center',
  },
  recordingText: {
    fontSize: 16,
    color: 'white',
    textAlign: 'center',
    backgroundColor: 'rgba(0,0,0,0.5)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    marginBottom: 10,
  },
  recordingIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,0,0,0.8)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 15,
  },
  recordingDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: 'white',
    marginRight: 8,
  },
  recordingDuration: {
    color: 'white',
    fontSize: 14,
    fontWeight: 'bold',
  },
  controls: {
    position: 'absolute',
    bottom: 50,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  controlButtons: {
    marginBottom: 20,
  },
  recordButton: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(255,255,255,0.3)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 4,
    borderColor: 'white',
  },
  recordButtonInner: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#FF6B6B',
  },
  stopButton: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(255,255,255,0.3)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 4,
    borderColor: 'white',
  },
  stopButtonInner: {
    width: 30,
    height: 30,
    backgroundColor: '#FF6B6B',
    borderRadius: 4,
  },
  instructionText: {
    color: 'white',
    fontSize: 14,
    textAlign: 'center',
    backgroundColor: 'rgba(0,0,0,0.5)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  previewContainer: {
    flex: 1,
    backgroundColor: 'black',
  },
  previewHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 50,
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  previewTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: 'white',
    textAlign: 'center',
    flex: 1,
  },
  videoPreview: {
    flex: 1,
    marginHorizontal: 20,
  },
  previewControls: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingHorizontal: 20,
    paddingVertical: 30,
  },
  retakeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 25,
    borderWidth: 1,
    borderColor: '#FF6B6B',
  },
  retakeButtonText: {
    color: '#FF6B6B',
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 8,
  },
  uploadButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#4CAF50',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 25,
  },
  uploadButtonDisabled: {
    backgroundColor: '#666',
  },
  uploadButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 8,
  },
});

export default VideoRecorder;

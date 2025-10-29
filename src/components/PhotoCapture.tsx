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
  Image,
  ScrollView,
} from 'react-native';
import { Camera, CameraType, CameraView } from 'expo-camera';
import { Ionicons } from '@expo/vector-icons';
import { deliveryService } from '../services/deliveryService';

const { width, height } = Dimensions.get('window');

interface PhotoCaptureProps {
  visible: boolean;
  onClose: () => void;
  onPhotosCaptured: (photoUrls: string[]) => void;
  deliveryId: string;
  captureType: 'pickup' | 'dropoff';
  deliveryPersonName: string;
}

const PhotoCapture: React.FC<PhotoCaptureProps> = ({
  visible,
  onClose,
  onPhotosCaptured,
  deliveryId,
  captureType,
  deliveryPersonName,
}) => {
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const [isCapturing, setIsCapturing] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [capturedPhotos, setCapturedPhotos] = useState<string[]>([]);
  const [showPreview, setShowPreview] = useState(false);
  
  const cameraRef = useRef<CameraView>(null);

  useEffect(() => {
    getCameraPermissions();
  }, []);

  const getCameraPermissions = async () => {
    const { status } = await Camera.requestCameraPermissionsAsync();
    setHasPermission(status === 'granted');
  };

  const takePhoto = async () => {
    if (!cameraRef.current || isCapturing) return;

    try {
      setIsCapturing(true);
      
      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.8,
        base64: false,
      });
      
      if (photo && photo.uri) {
        setCapturedPhotos(prev => [...prev, photo.uri]);
        
        if (capturedPhotos.length + 1 >= 2) {
          setShowPreview(true);
        }
      }
    } catch (error) {
      console.error('Error taking photo:', error);
      Alert.alert('خطأ', 'حدث خطأ أثناء التقاط الصورة');
    } finally {
      setIsCapturing(false);
    }
  };

  const retakePhotos = () => {
    setCapturedPhotos([]);
    setShowPreview(false);
  };

  const uploadPhotos = async () => {
    if (capturedPhotos.length === 0) return;

    try {
      setIsUploading(true);
      const uploadedUrls: string[] = [];
      
      for (let i = 0; i < capturedPhotos.length; i++) {
        const photoUri = capturedPhotos[i];
        
        // Create file name
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
        const fileName = `${deliveryId}_${captureType}_${i + 1}_${timestamp}.jpg`;
        
        // Convert URI to blob
        const response = await fetch(photoUri);
        const blob = await response.blob();
        
        // Upload to Supabase storage
        const photoUrl = await deliveryService.uploadPhoto(blob, fileName);
        uploadedUrls.push(photoUrl);
        
        // Record photo in database
        await deliveryService.recordPhoto(
          deliveryId,
          captureType,
          photoUrl,
          i + 1,
          blob.size
        );
      }
      
      Alert.alert(
        'تم بنجاح',
        'تم التقاط الصور وإرسالها للعميل',
        [
          {
            text: 'موافق',
            onPress: () => {
              onPhotosCaptured(uploadedUrls);
              onClose();
            },
          },
        ]
      );
    } catch (error) {
      console.error('Error uploading photos:', error);
      Alert.alert('خطأ', 'حدث خطأ أثناء رفع الصور');
    } finally {
      setIsUploading(false);
    }
  };

  const getCaptureTypeText = () => {
    return captureType === 'pickup' ? 'استلام الحيوان' : 'التسليم';
  };

  if (hasPermission === null) {
    return (
      <Modal visible={visible} animationType="slide">
        <View style={styles.container}>
          <View style={styles.centerContent}>
            <ActivityIndicator size="large" color="#007AFF" />
            <Text style={styles.loadingText}>طلب إذن الكاميرا...</Text>
          </View>
        </View>
      </Modal>
    );
  }

  if (hasPermission === false) {
    return (
      <Modal visible={visible} animationType="slide">
        <View style={styles.container}>
          <View style={styles.centerContent}>
            <Ionicons name="camera-off" size={64} color="#FF3B30" />
            <Text style={styles.errorText}>لا يمكن الوصول للكاميرا</Text>
            <Text style={styles.errorSubtext}>
              يرجى السماح بالوصول للكاميرا من إعدادات التطبيق
            </Text>
            <TouchableOpacity style={styles.button} onPress={onClose}>
              <Text style={styles.buttonText}>إغلاق</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    );
  }

  if (showPreview) {
    return (
      <Modal visible={visible} animationType="slide">
        <View style={styles.container}>
          <View style={styles.header}>
            <Text style={styles.headerTitle}>معاينة الصور</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Ionicons name="close" size={24} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
          
          <ScrollView style={styles.previewContainer}>
            {capturedPhotos.map((photoUri, index) => (
              <View key={index} style={styles.photoPreview}>
                <Image source={{ uri: photoUri }} style={styles.previewImage} />
                <Text style={styles.photoLabel}>صورة {index + 1}</Text>
              </View>
            ))}
          </ScrollView>
          
          <View style={styles.previewActions}>
            <TouchableOpacity 
              style={[styles.button, styles.retakeButton]} 
              onPress={retakePhotos}
              disabled={isUploading}
            >
              <Text style={styles.buttonText}>إعادة التقاط</Text>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={[styles.button, styles.uploadButton]} 
              onPress={uploadPhotos}
              disabled={isUploading}
            >
              {isUploading ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.buttonText}>رفع الصور</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    );
  }

  return (
    <Modal visible={visible} animationType="slide">
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>
            {getCaptureTypeText()} - {deliveryPersonName}
          </Text>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Ionicons name="close" size={24} color="#FFFFFF" />
          </TouchableOpacity>
        </View>

        <CameraView
          ref={cameraRef}
          style={styles.camera}
          facing="back"
        >
          <View style={styles.cameraOverlay}>
            <View style={styles.instructionsContainer}>
              <Text style={styles.instructionsText}>
                التقط صورتين لـ {getCaptureTypeText()}
              </Text>
              <Text style={styles.photoCount}>
                {capturedPhotos.length}/2
              </Text>
            </View>
            
            <View style={styles.cameraControls}>
              <TouchableOpacity
                style={[
                  styles.captureButton,
                  isCapturing && styles.captureButtonDisabled
                ]}
                onPress={takePhoto}
                disabled={isCapturing || capturedPhotos.length >= 2}
              >
                {isCapturing ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Ionicons name="camera" size={32} color="#FFFFFF" />
                )}
              </TouchableOpacity>
            </View>
          </View>
        </CameraView>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 50,
    paddingBottom: 20,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  closeButton: {
    padding: 8,
  },
  camera: {
    flex: 1,
  },
  cameraOverlay: {
    flex: 1,
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 40,
  },
  instructionsContainer: {
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    paddingVertical: 20,
    paddingHorizontal: 30,
    borderRadius: 15,
  },
  instructionsText: {
    fontSize: 16,
    color: '#FFFFFF',
    textAlign: 'center',
    marginBottom: 10,
  },
  photoCount: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#007AFF',
  },
  cameraControls: {
    alignItems: 'center',
  },
  captureButton: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#007AFF',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 4,
    borderColor: '#FFFFFF',
  },
  captureButtonDisabled: {
    backgroundColor: '#666666',
  },
  centerContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  loadingText: {
    fontSize: 16,
    color: '#FFFFFF',
    marginTop: 20,
  },
  errorText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFFFFF',
    textAlign: 'center',
    marginTop: 20,
  },
  errorSubtext: {
    fontSize: 14,
    color: '#CCCCCC',
    textAlign: 'center',
    marginTop: 10,
    lineHeight: 20,
  },
  button: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 30,
    paddingVertical: 15,
    borderRadius: 25,
    marginTop: 30,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  previewContainer: {
    flex: 1,
    padding: 20,
  },
  photoPreview: {
    marginBottom: 20,
    alignItems: 'center',
  },
  previewImage: {
    width: width - 40,
    height: (width - 40) * 0.75,
    borderRadius: 10,
  },
  photoLabel: {
    fontSize: 16,
    color: '#FFFFFF',
    marginTop: 10,
  },
  previewActions: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingHorizontal: 20,
    paddingVertical: 20,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
  },
  retakeButton: {
    backgroundColor: '#FF3B30',
    flex: 0.4,
  },
  uploadButton: {
    backgroundColor: '#34C759',
    flex: 0.4,
  },
});

export default PhotoCapture;





import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  Alert,
  TextInput,
} from 'react-native';
import { Button } from '../components/Button';
import { Input } from '../components/Input';
import { COLORS, SPACING, FONT_SIZES } from '../utils/constants';
import { doctorService } from '../services/doctorService';

interface ProfileSetupScreenProps {
  onComplete: (profileData: {
    name: string;
    clinicName: string;
    location: string;
    certificates: string[];
    clinicImages: string[];
  }) => void;
  doctorId: string;
}

export const ProfileSetupScreen: React.FC<ProfileSetupScreenProps> = ({ onComplete, doctorId }) => {
  const [name, setName] = useState('');
  const [clinicName, setClinicName] = useState('');
  const [location, setLocation] = useState('');
  const [certificates, setCertificates] = useState<string[]>(['']);
  const [clinicImages, setClinicImages] = useState<string[]>([]);

  const addCertificate = () => {
    setCertificates(prev => [...prev, '']);
  };

  const removeCertificate = (index: number) => {
    if (certificates.length > 1) {
      setCertificates(prev => prev.filter((_, i) => i !== index));
    }
  };

  const updateCertificate = (index: number, value: string) => {
    setCertificates(prev => prev.map((cert, i) => i === index ? value : cert));
  };

  const addImage = () => {
    // محاكاة إضافة صورة
    Alert.alert('إضافة صورة', 'سيتم إضافة هذه الميزة لاحقاً');
  };

  const removeImage = (index: number) => {
    setClinicImages(prev => prev.filter((_, i) => i !== index));
  };

  const handleComplete = async () => {
    if (!name.trim()) {
      Alert.alert('خطأ', 'يرجى إدخال اسمك');
      return;
    }

    if (!clinicName.trim()) {
      Alert.alert('خطأ', 'يرجى إدخال اسم العيادة');
      return;
    }

    if (!location.trim()) {
      Alert.alert('خطأ', 'يرجى إدخال موقع العيادة');
      return;
    }

    const validCertificates = certificates.filter(cert => cert.trim());
    
    try {
      // حفظ بيانات الملف الشخصي في قاعدة البيانات
      await doctorService.updateDoctorProfile(doctorId, {
        name: name.trim(),
        clinicName: clinicName.trim(),
        location: location.trim(),
        certificates: validCertificates,
        clinicImages,
      });

      onComplete({
        name: name.trim(),
        clinicName: clinicName.trim(),
        location: location.trim(),
        certificates: validCertificates,
        clinicImages,
      });
    } catch (error) {
      console.error('Error saving profile:', error);
      Alert.alert('خطأ', 'حدث خطأ أثناء حفظ البيانات. حاول مرة أخرى.');
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>إعداد الملف الشخصي</Text>
        <Text style={styles.subtitle}>
          أكمل معلوماتك لإنشاء ملفك الشخصي
        </Text>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.form}>
          <Input
            label="اسمك الكامل"
            placeholder="أدخل اسمك الكامل"
            value={name}
            onChangeText={setName}
          />

          <Input
            label="اسم العيادة"
            placeholder="أدخل اسم العيادة"
            value={clinicName}
            onChangeText={setClinicName}
          />

          <Input
            label="موقع العيادة"
            placeholder="أدخل عنوان العيادة"
            value={location}
            onChangeText={setLocation}
          />

          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>الشهادات (اختياري)</Text>
              <TouchableOpacity onPress={addCertificate} style={styles.addButton}>
                <Text style={styles.addButtonText}>+ إضافة</Text>
              </TouchableOpacity>
            </View>
            
            {certificates.map((cert, index) => (
              <View key={index} style={styles.certificateItem}>
                <TextInput
                  style={styles.certificateInput}
                  placeholder="أدخل اسم الشهادة"
                  value={cert}
                  onChangeText={(value) => updateCertificate(index, value)}
                />
                {certificates.length > 1 && (
                  <TouchableOpacity
                    onPress={() => removeCertificate(index)}
                    style={styles.removeButton}
                  >
                    <Text style={styles.removeButtonText}>×</Text>
                  </TouchableOpacity>
                )}
              </View>
            ))}
          </View>

          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>صور العيادة (اختياري)</Text>
              <TouchableOpacity onPress={addImage} style={styles.addButton}>
                <Text style={styles.addButtonText}>+ إضافة</Text>
              </TouchableOpacity>
            </View>
            
            {clinicImages.length === 0 ? (
              <View style={styles.emptyImagesContainer}>
                <Text style={styles.emptyImagesText}>
                  لم يتم إضافة أي صور بعد
                </Text>
              </View>
            ) : (
              <View style={styles.imagesContainer}>
                {clinicImages.map((image, index) => (
                  <View key={index} style={styles.imageItem}>
                    <Text style={styles.imageText}>صورة {index + 1}</Text>
                    <TouchableOpacity
                      onPress={() => removeImage(index)}
                      style={styles.removeImageButton}
                    >
                      <Text style={styles.removeButtonText}>×</Text>
                    </TouchableOpacity>
                  </View>
                ))}
              </View>
            )}
          </View>
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <Button
          title="إنهاء الإعداد"
          onPress={handleComplete}
          style={styles.completeButton}
        />
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.lg,
    paddingBottom: SPACING.md,
  },
  title: {
    fontSize: FONT_SIZES.xxl,
    fontWeight: 'bold',
    color: COLORS.text,
    marginBottom: SPACING.sm,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.lg,
  },
  form: {
    width: '100%',
  },
  section: {
    marginTop: SPACING.lg,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  sectionTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '600',
    color: COLORS.text,
  },
  addButton: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderWidth: 1,
    borderColor: COLORS.primary,
    borderRadius: 4,
  },
  addButtonText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.primary,
    fontWeight: '500',
  },
  certificateItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  certificateInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    fontSize: FONT_SIZES.md,
    color: COLORS.text,
    backgroundColor: COLORS.secondary,
    marginRight: SPACING.sm,
  },
  removeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.error,
    alignItems: 'center',
    justifyContent: 'center',
  },
  removeButtonText: {
    color: COLORS.secondary,
    fontSize: FONT_SIZES.lg,
    fontWeight: 'bold',
  },
  emptyImagesContainer: {
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderStyle: 'dashed',
    borderRadius: 8,
    alignItems: 'center',
  },
  emptyImagesText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
  },
  imagesContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  imageItem: {
    width: '48%',
    height: 80,
    backgroundColor: COLORS.surface,
    borderRadius: 8,
    marginBottom: SPACING.sm,
    marginRight: '2%',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  imageText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
  },
  removeImageButton: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: COLORS.error,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footer: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.lg,
  },
  completeButton: {
    width: '100%',
  },
});

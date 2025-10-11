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
import { COLORS, SPACING, FONT_SIZES, SPECIALIZATIONS, SERVICES } from '../utils/constants';
import { doctorService } from '../services/doctorService';

interface ProfileEditScreenProps {
  doctorData: {
    name: string;
    phoneNumber: string;
    clinicName: string;
    location: string;
    specializations: string[];
    services: string[];
    certificates: string[];
    clinicImages: string[];
  };
  doctorId: string;
  onSave: (updatedData: any) => void;
  onBack: () => void;
}

export const ProfileEditScreen: React.FC<ProfileEditScreenProps> = ({
  doctorData,
  doctorId,
  onSave,
  onBack,
}) => {
  const [name, setName] = useState(doctorData.name);
  const [clinicName, setClinicName] = useState(doctorData.clinicName);
  const [location, setLocation] = useState(doctorData.location);
  const [specializations, setSpecializations] = useState<string[]>(doctorData.specializations);
  const [services, setServices] = useState<string[]>(doctorData.services);
  const [certificates, setCertificates] = useState<string[]>(doctorData.certificates);
  const [clinicImages, setClinicImages] = useState<string[]>(doctorData.clinicImages);
  const [activeTab, setActiveTab] = useState<'basic' | 'specializations' | 'services' | 'certificates'>('basic');

  const toggleSpecialization = (specialization: string) => {
    setSpecializations(prev => 
      prev.includes(specialization)
        ? prev.filter(s => s !== specialization)
        : [...prev, specialization]
    );
  };

  const toggleService = (service: string) => {
    setServices(prev => 
      prev.includes(service)
        ? prev.filter(s => s !== service)
        : [...prev, service]
    );
  };

  const addCertificate = () => {
    setCertificates(prev => [...prev, '']);
  };

  const removeCertificate = (index: number) => {
    setCertificates(prev => prev.filter((_, i) => i !== index));
  };

  const updateCertificate = (index: number, value: string) => {
    setCertificates(prev => prev.map((cert, i) => i === index ? value : cert));
  };

  const addImage = () => {
    Alert.alert('إضافة صورة', 'سيتم إضافة هذه الميزة لاحقاً');
  };

  const removeImage = (index: number) => {
    setClinicImages(prev => prev.filter((_, i) => i !== index));
  };

  const handleSave = async () => {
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

    if (specializations.length === 0) {
      Alert.alert('خطأ', 'يرجى اختيار تخصص واحد على الأقل');
      return;
    }

    if (services.length === 0) {
      Alert.alert('خطأ', 'يرجى اختيار خدمة واحدة على الأقل');
      return;
    }

    const validCertificates = certificates.filter(cert => cert.trim());
    
    try {
      // حفظ التحديثات في قاعدة البيانات
      await doctorService.updateDoctor(doctorId, {
        name: name.trim(),
        clinicName: clinicName.trim(),
        location: location.trim(),
        specializations,
        services,
        certificates: validCertificates,
        clinicImages,
      });

      onSave({
        name: name.trim(),
        clinicName: clinicName.trim(),
        location: location.trim(),
        specializations,
        services,
        certificates: validCertificates,
        clinicImages,
      });
    } catch (error) {
      console.error('Error saving profile updates:', error);
      Alert.alert('خطأ', 'حدث خطأ أثناء حفظ التحديثات. حاول مرة أخرى.');
    }
  };

  const renderBasicInfo = () => (
    <View style={styles.tabContent}>
      <Input
        label="اسمك الكامل"
        placeholder="أدخل اسمك الكامل"
        value={name}
        onChangeText={setName}
      />

      <Input
        label="رقم الهاتف"
        placeholder="05xxxxxxxx"
        value={doctorData.phoneNumber}
        editable={false}
        style={styles.disabledInput}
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
    </View>
  );

  const renderSpecializations = () => (
    <View style={styles.tabContent}>
      <Text style={styles.sectionDescription}>
        اختر التخصصات التي تقدمها
      </Text>
      <View style={styles.optionsContainer}>
        {SPECIALIZATIONS.map((specialization) => {
          const isSelected = specializations.includes(specialization);
          return (
            <TouchableOpacity
              key={specialization}
              style={[
                styles.optionItem,
                isSelected && styles.selectedOptionItem,
              ]}
              onPress={() => toggleSpecialization(specialization)}
            >
              <Text style={[
                styles.optionText,
                isSelected && styles.selectedOptionText,
              ]}>
                {specialization}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );

  const renderServices = () => (
    <View style={styles.tabContent}>
      <Text style={styles.sectionDescription}>
        اختر الخدمات التي تقدمها
      </Text>
      <View style={styles.optionsContainer}>
        {SERVICES.map((service) => {
          const isSelected = services.includes(service);
          return (
            <TouchableOpacity
              key={service}
              style={[
                styles.optionItem,
                isSelected && styles.selectedOptionItem,
              ]}
              onPress={() => toggleService(service)}
            >
              <Text style={[
                styles.optionText,
                isSelected && styles.selectedOptionText,
              ]}>
                {service}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );

  const renderCertificates = () => (
    <View style={styles.tabContent}>
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionDescription}>
          أضف شهاداتك المهنية
        </Text>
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
          <TouchableOpacity
            onPress={() => removeCertificate(index)}
            style={styles.removeButton}
          >
            <Text style={styles.removeButtonText}>×</Text>
          </TouchableOpacity>
        </View>
      ))}

      <View style={styles.imagesSection}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionDescription}>
            صور العيادة
          </Text>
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
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack} style={styles.backButton}>
          <Text style={styles.backButtonText}>← رجوع</Text>
        </TouchableOpacity>
        <Text style={styles.title}>تعديل الملف الشخصي</Text>
        <View style={styles.placeholder} />
      </View>

      <View style={styles.tabsContainer}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'basic' && styles.activeTab]}
          onPress={() => setActiveTab('basic')}
        >
          <Text style={[styles.tabText, activeTab === 'basic' && styles.activeTabText]}>
            المعلومات الأساسية
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'specializations' && styles.activeTab]}
          onPress={() => setActiveTab('specializations')}
        >
          <Text style={[styles.tabText, activeTab === 'specializations' && styles.activeTabText]}>
            التخصصات
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'services' && styles.activeTab]}
          onPress={() => setActiveTab('services')}
        >
          <Text style={[styles.tabText, activeTab === 'services' && styles.activeTabText]}>
            الخدمات
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'certificates' && styles.activeTab]}
          onPress={() => setActiveTab('certificates')}
        >
          <Text style={[styles.tabText, activeTab === 'certificates' && styles.activeTabText]}>
            الشهادات
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {activeTab === 'basic' && renderBasicInfo()}
        {activeTab === 'specializations' && renderSpecializations()}
        {activeTab === 'services' && renderServices()}
        {activeTab === 'certificates' && renderCertificates()}
      </ScrollView>

      <View style={styles.footer}>
        <Button
          title="حفظ التغييرات"
          onPress={handleSave}
          style={styles.saveButton}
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  backButton: {
    paddingVertical: SPACING.sm,
  },
  backButtonText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.primary,
    fontWeight: '500',
  },
  title: {
    fontSize: FONT_SIZES.lg,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  placeholder: {
    width: 60,
  },
  tabsContainer: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    paddingHorizontal: SPACING.lg,
  },
  tab: {
    flex: 1,
    paddingVertical: SPACING.sm,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  activeTab: {
    borderBottomColor: COLORS.primary,
  },
  tabText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  activeTabText: {
    color: COLORS.primary,
    fontWeight: '600',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.lg,
  },
  tabContent: {
    width: '100%',
  },
  disabledInput: {
    backgroundColor: COLORS.surface,
    color: COLORS.textSecondary,
  },
  sectionDescription: {
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
    marginBottom: SPACING.lg,
    textAlign: 'center',
  },
  optionsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  optionItem: {
    width: '48%',
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.sm,
    marginBottom: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    backgroundColor: COLORS.secondary,
    alignItems: 'center',
  },
  selectedOptionItem: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  optionText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.text,
    textAlign: 'center',
  },
  selectedOptionText: {
    color: COLORS.secondary,
    fontWeight: '600',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md,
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
  imagesSection: {
    marginTop: SPACING.lg,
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
  saveButton: {
    width: '100%',
  },
});

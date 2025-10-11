import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { Button } from '../components/Button';
import { COLORS, SPACING, FONT_SIZES, SPECIALIZATIONS, SERVICES } from '../utils/constants';
import { doctorService } from '../services/doctorService';

interface OnboardingScreenProps {
  onComplete: (specializations: string[], services: string[]) => void;
  doctorId: string;
}

export const OnboardingScreen: React.FC<OnboardingScreenProps> = ({ onComplete, doctorId }) => {
  const [selectedSpecializations, setSelectedSpecializations] = useState<string[]>([]);
  const [selectedServices, setSelectedServices] = useState<string[]>([]);
  const [currentStep, setCurrentStep] = useState<'specializations' | 'services'>('specializations');

  const toggleSpecialization = (specialization: string) => {
    setSelectedSpecializations(prev => 
      prev.includes(specialization)
        ? prev.filter(s => s !== specialization)
        : [...prev, specialization]
    );
  };

  const toggleService = (service: string) => {
    setSelectedServices(prev => 
      prev.includes(service)
        ? prev.filter(s => s !== service)
        : [...prev, service]
    );
  };

  const handleNext = async () => {
    if (currentStep === 'specializations') {
      if (selectedSpecializations.length === 0) {
        Alert.alert('تنبيه', 'يرجى اختيار تخصص واحد على الأقل');
        return;
      }
      setCurrentStep('services');
    } else {
      if (selectedServices.length === 0) {
        Alert.alert('تنبيه', 'يرجى اختيار خدمة واحدة على الأقل');
        return;
      }
      
      try {
        // حفظ التخصصات والخدمات في قاعدة البيانات
        await doctorService.updateDoctorSpecializationsAndServices(
          doctorId,
          selectedSpecializations,
          selectedServices
        );
        
        onComplete(selectedSpecializations, selectedServices);
      } catch (error) {
        console.error('Error saving specializations and services:', error);
        Alert.alert('خطأ', 'حدث خطأ أثناء حفظ البيانات. حاول مرة أخرى.');
      }
    }
  };

  const handleBack = () => {
    if (currentStep === 'services') {
      setCurrentStep('specializations');
    }
  };

  const renderSpecializationItem = (specialization: string) => {
    const isSelected = selectedSpecializations.includes(specialization);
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
  };

  const renderServiceItem = (service: string) => {
    const isSelected = selectedServices.includes(service);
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
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>
          {currentStep === 'specializations' ? 'اختر تخصصاتك' : 'اختر خدماتك'}
        </Text>
        <Text style={styles.subtitle}>
          {currentStep === 'specializations' 
            ? 'ما هي التخصصات التي تقدمها؟' 
            : 'ما هي الخدمات التي تقدمها؟'
          }
        </Text>
        <View style={styles.progressContainer}>
          <View style={styles.progressBar}>
            <View style={[
              styles.progressFill,
              { width: currentStep === 'specializations' ? '50%' : '100%' }
            ]} />
          </View>
          <Text style={styles.progressText}>
            {currentStep === 'specializations' ? '1 من 2' : '2 من 2'}
          </Text>
        </View>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.optionsContainer}>
          {currentStep === 'specializations' 
            ? SPECIALIZATIONS.map(renderSpecializationItem)
            : SERVICES.map(renderServiceItem)
          }
        </View>
      </ScrollView>

      <View style={styles.footer}>
        {currentStep === 'services' && (
          <Button
            title="السابق"
            onPress={handleBack}
            variant="secondary"
            style={styles.backButton}
          />
        )}
        <Button
          title={currentStep === 'specializations' ? 'التالي' : 'إنهاء'}
          onPress={handleNext}
          style={styles.nextButton}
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
    marginBottom: SPACING.lg,
  },
  progressContainer: {
    alignItems: 'center',
  },
  progressBar: {
    width: '100%',
    height: 4,
    backgroundColor: COLORS.border,
    borderRadius: 2,
    marginBottom: SPACING.sm,
  },
  progressFill: {
    height: '100%',
    backgroundColor: COLORS.primary,
    borderRadius: 2,
  },
  progressText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.lg,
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
  footer: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.lg,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  backButton: {
    flex: 0.4,
    marginRight: SPACING.sm,
  },
  nextButton: {
    flex: 0.6,
  },
});

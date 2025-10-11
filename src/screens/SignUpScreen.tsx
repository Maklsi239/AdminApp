import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ScrollView,
} from 'react-native';
import { Button } from '../components/Button';
import { Input } from '../components/Input';
import { COLORS, SPACING, FONT_SIZES } from '../utils/constants';
import { doctorService } from '../services/doctorService';

interface SignUpScreenProps {
  onSignUp: (phoneNumber: string) => void;
  onNavigateToLogin: () => void;
}

export const SignUpScreen: React.FC<SignUpScreenProps> = ({
  onSignUp,
  onNavigateToLogin,
}) => {
  const [phoneNumber, setPhoneNumber] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSignUp = async () => {
    if (!phoneNumber.trim()) {
      Alert.alert('خطأ', 'يرجى إدخال رقم الهاتف');
      return;
    }

    if (phoneNumber.length < 10) {
      Alert.alert('خطأ', 'رقم الهاتف غير صحيح');
      return;
    }

    setLoading(true);
    
    try {
      // التحقق من وجود الطبيب مسبقاً
      const existingDoctor = await doctorService.getDoctorByPhone(phoneNumber);
      
      if (existingDoctor) {
        Alert.alert('خطأ', 'رقم الهاتف مسجل مسبقاً. يرجى تسجيل الدخول بدلاً من ذلك.');
        onNavigateToLogin();
        return;
      }

      // إنشاء طبيب جديد
      await doctorService.createDoctor({
        phoneNumber,
        specializations: [],
        services: [],
        isNewUser: true,
      });

      Alert.alert('نجح التسجيل', 'تم إنشاء حسابك بنجاح!');
      onSignUp(phoneNumber);
    } catch (error) {
      console.error('Sign up error:', error);
      Alert.alert('خطأ', 'حدث خطأ أثناء إنشاء الحساب. حاول مرة أخرى.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardAvoidingView}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.content}>
            <View style={styles.header}>
              <Text style={styles.title}>إنشاء حساب جديد</Text>
              <Text style={styles.subtitle}>
                ابدأ رحلتك كطبيب بيطري معنا
              </Text>
            </View>

            <View style={styles.form}>
              <Input
                label="رقم الهاتف"
                placeholder="05xxxxxxxx"
                value={phoneNumber}
                onChangeText={setPhoneNumber}
                keyboardType="phone-pad"
                maxLength={10}
              />

              <View style={styles.termsContainer}>
                <Text style={styles.termsText}>
                  بإنشاء حساب، أنت توافق على{' '}
                  <Text style={styles.termsLink}>شروط الاستخدام</Text>
                  {' '}و{' '}
                  <Text style={styles.termsLink}>سياسة الخصوصية</Text>
                </Text>
              </View>

              <Button
                title="إنشاء الحساب"
                onPress={handleSignUp}
                disabled={loading}
                style={styles.signUpButton}
              />

              <View style={styles.divider}>
                <View style={styles.dividerLine} />
                <Text style={styles.dividerText}>أو</Text>
                <View style={styles.dividerLine} />
              </View>

              <Button
                title="تسجيل الدخول"
                onPress={onNavigateToLogin}
                variant="secondary"
              />
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  keyboardAvoidingView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },
  content: {
    flex: 1,
    paddingHorizontal: SPACING.lg,
    justifyContent: 'center',
    paddingVertical: SPACING.xl,
  },
  header: {
    alignItems: 'center',
    marginBottom: SPACING.xxl,
  },
  title: {
    fontSize: FONT_SIZES.xxxl,
    fontWeight: 'bold',
    color: COLORS.text,
    marginBottom: SPACING.sm,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 24,
  },
  form: {
    width: '100%',
  },
  termsContainer: {
    marginVertical: SPACING.md,
  },
  termsText: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 18,
  },
  termsLink: {
    color: COLORS.primary,
    textDecorationLine: 'underline',
  },
  signUpButton: {
    marginTop: SPACING.lg,
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: SPACING.lg,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: COLORS.border,
  },
  dividerText: {
    marginHorizontal: SPACING.md,
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
  },
});

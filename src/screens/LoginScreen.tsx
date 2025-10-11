import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { Button } from '../components/Button';
import { Input } from '../components/Input';
import { COLORS, SPACING, FONT_SIZES } from '../utils/constants';
import { doctorService } from '../services/doctorService';

interface LoginScreenProps {
  onLogin: (phoneNumber: string) => void;
  onNavigateToSignUp: () => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({
  onLogin,
  onNavigateToSignUp,
}) => {
  const [phoneNumber, setPhoneNumber] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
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
      // البحث عن الطبيب في قاعدة البيانات
      const doctor = await doctorService.getDoctorByPhone(phoneNumber);
      
      if (doctor) {
        // طبيب موجود
        console.log('🏥 Doctor found:', doctor.name, 'ID:', doctor.id);
        
        // Check if this is the boarding institution
        if (phoneNumber === '5544400000') {
          console.log('🏠 Boarding institution login detected!');
          Alert.alert(
            'مرحباً بك',
            `مرحباً بك في ${doctor.name}\nمركز المبيت والرعاية للحيوانات الأليفة`,
            [{ text: 'متابعة', onPress: () => onLogin(phoneNumber) }]
          );
        } else {
          console.log('🏥 Regular clinic doctor login');
          onLogin(phoneNumber);
        }
      } else {
        // طبيب غير موجود
        Alert.alert(
          'طبيب غير مسجل',
          'رقم الهاتف غير مسجل. هل تريد إنشاء حساب جديد؟',
          [
            { text: 'إلغاء', style: 'cancel' },
            { text: 'إنشاء حساب', onPress: () => onNavigateToSignUp() }
          ]
        );
      }
    } catch (error) {
      console.error('Login error:', error);
      Alert.alert('خطأ', 'حدث خطأ أثناء تسجيل الدخول. حاول مرة أخرى.');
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
        <View style={styles.content}>
          <View style={styles.header}>
            <Text style={styles.title}>تسجيل الدخول</Text>
            <Text style={styles.subtitle}>
              مرحباً بك في تطبيق الأطباء البيطريين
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

            <Button
              title="تسجيل الدخول"
              onPress={handleLogin}
              disabled={loading}
              style={styles.loginButton}
            />

            <View style={styles.divider}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>أو</Text>
              <View style={styles.dividerLine} />
            </View>

            <Button
              title="إنشاء حساب جديد"
              onPress={onNavigateToSignUp}
              variant="secondary"
            />
          </View>
        </View>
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
  content: {
    flex: 1,
    paddingHorizontal: SPACING.lg,
    justifyContent: 'center',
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
  loginButton: {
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

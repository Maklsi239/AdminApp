import React, { useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { View, StyleSheet } from 'react-native';
import { LoginScreen } from './src/screens/LoginScreen';
import { SignUpScreen } from './src/screens/SignUpScreen';
import { OnboardingScreen } from './src/screens/OnboardingScreen';
import { ProfileSetupScreen } from './src/screens/ProfileSetupScreen';
import { DashboardScreen } from './src/screens/DashboardScreen';
import { ProfileEditScreen } from './src/screens/ProfileEditScreen';
import { AdminPanelScreen } from './src/screens/AdminPanelScreen';
import { DeliveryDashboardScreen } from './src/screens/DeliveryDashboardScreen';
import { DeliveryDetailsScreen } from './src/screens/DeliveryDetailsScreen';
import { Doctor } from './src/types';
import { COLORS } from './src/utils/constants';
import { doctorService } from './src/services/doctorService';
import { deliveryService, DeliveryPerson, Delivery } from './src/services/deliveryService';

type AppState = 
  | 'login'
  | 'signup'
  | 'onboarding'
  | 'profile-setup'
  | 'dashboard'
  | 'profile-edit'
  | 'admin-panel'
  | 'delivery-dashboard'
  | 'delivery-details';

export default function App() {
  const [currentScreen, setCurrentScreen] = useState<AppState>('login');
  const [currentDoctor, setCurrentDoctor] = useState<Doctor | null>(null);
  const [currentDeliveryPerson, setCurrentDeliveryPerson] = useState<DeliveryPerson | null>(null);
  const [selectedDelivery, setSelectedDelivery] = useState<Delivery | null>(null);

  const handleLogin = async (phoneNumber: string) => {
    try {
      // First check if this is a delivery person
      const deliveryPerson = await deliveryService.getDeliveryPersonByPhone(phoneNumber);
      
      if (deliveryPerson) {
        console.log('🚚 Delivery person detected:', deliveryPerson.name);
        setCurrentDeliveryPerson(deliveryPerson);
        setCurrentScreen('delivery-dashboard');
        return;
      }

      // Then check if this is a doctor
      const doctor = await doctorService.getDoctorByPhone(phoneNumber);
      
      if (doctor) {
        setCurrentDoctor(doctor);
        
        // Check if this is an admin user
        if (doctor.isAdmin) {
          console.log('🔧 Admin user detected:', doctor.name);
          setCurrentScreen('admin-panel');
        } else if (doctor.isNewUser) {
          setCurrentScreen('onboarding');
        } else {
          setCurrentScreen('dashboard');
        }
      }
    } catch (error) {
      console.error('Login error:', error);
    }
  };

  const handleSignUp = async (phoneNumber: string) => {
    try {
      // إنشاء طبيب جديد في قاعدة البيانات
      const newDoctor = await doctorService.createDoctor({
        phoneNumber,
        specializations: [],
        services: [],
        isNewUser: true,
      });
      
      setCurrentDoctor(newDoctor);
      setCurrentScreen('onboarding');
    } catch (error) {
      console.error('Sign up error:', error);
    }
  };

  const handleOnboardingComplete = (specializations: string[], services: string[]) => {
    if (currentDoctor) {
      setCurrentDoctor({
        ...currentDoctor,
        specializations,
        services,
      });
      setCurrentScreen('profile-setup');
    }
  };

  const handleProfileSetupComplete = (profileData: any) => {
    if (currentDoctor) {
      setCurrentDoctor({
        ...currentDoctor,
        ...profileData,
        isNewUser: false,
      });
      setCurrentScreen('dashboard');
    }
  };

  const handleEditProfile = () => {
    setCurrentScreen('profile-edit');
  };

  const handleSaveProfile = (updatedData: any) => {
    if (currentDoctor) {
      setCurrentDoctor({
        ...currentDoctor,
        ...updatedData,
      });
      setCurrentScreen('dashboard');
    }
  };

  const handleLogout = () => {
    setCurrentDoctor(null);
    setCurrentDeliveryPerson(null);
    setSelectedDelivery(null);
    setCurrentScreen('login');
  };

  const handleDeliverySelect = (delivery: Delivery) => {
    setSelectedDelivery(delivery);
    setCurrentScreen('delivery-details');
  };

  const handleDeliveryBack = () => {
    setSelectedDelivery(null);
    setCurrentScreen('delivery-dashboard');
  };

  const renderCurrentScreen = () => {
    switch (currentScreen) {
      case 'login':
        return (
          <LoginScreen
            onLogin={handleLogin}
            onNavigateToSignUp={() => setCurrentScreen('signup')}
          />
        );
      
      case 'signup':
        return (
          <SignUpScreen
            onSignUp={handleSignUp}
            onNavigateToLogin={() => setCurrentScreen('login')}
          />
        );
      
      case 'onboarding':
        return currentDoctor ? (
          <OnboardingScreen
            onComplete={handleOnboardingComplete}
            doctorId={currentDoctor.id}
          />
        ) : null;
      
      case 'profile-setup':
        return currentDoctor ? (
          <ProfileSetupScreen
            onComplete={handleProfileSetupComplete}
            doctorId={currentDoctor.id}
          />
        ) : null;
      
      case 'dashboard':
        return currentDoctor ? (
          <DashboardScreen
            doctorName={currentDoctor.name || 'دكتور'}
            clinicName={currentDoctor.clinicName || 'عيادة'}
            doctorId={currentDoctor.id}
            onEditProfile={handleEditProfile}
            onLogout={handleLogout}
          />
        ) : null;
      
      case 'profile-edit':
        return currentDoctor ? (
          <ProfileEditScreen
            doctorData={{
              name: currentDoctor.name || '',
              phoneNumber: currentDoctor.phoneNumber,
              clinicName: currentDoctor.clinicName || '',
              location: currentDoctor.location || '',
              specializations: currentDoctor.specializations,
              services: currentDoctor.services,
              certificates: currentDoctor.certificates || [],
              clinicImages: currentDoctor.clinicImages || [],
            }}
            doctorId={currentDoctor.id}
            onSave={handleSaveProfile}
            onBack={() => setCurrentScreen('dashboard')}
          />
        ) : null;
      
      case 'admin-panel':
        return <AdminPanelScreen />;
      
      case 'delivery-dashboard':
        return currentDeliveryPerson ? (
          <DeliveryDashboardScreen
            deliveryPerson={currentDeliveryPerson}
            onNavigateToDetails={handleDeliverySelect}
            onLogout={handleLogout}
          />
        ) : null;
      
      case 'delivery-details':
        return selectedDelivery ? (
          <DeliveryDetailsScreen
            delivery={selectedDelivery}
            onBack={handleDeliveryBack}
          />
        ) : null;
      
      default:
        return null;
    }
  };

  return (
    <View style={styles.container}>
      {renderCurrentScreen()}
      <StatusBar style="dark" backgroundColor={COLORS.background} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
});

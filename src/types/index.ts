export interface Doctor {
  id: string;
  phoneNumber: string;
  name?: string;
  clinicName?: string;
  location?: string;
  specializations: string[];
  services: string[];
  certificates?: string[];
  clinicImages?: string[];
  isNewUser: boolean;
  isAdmin?: boolean;
}

export interface Appointment {
  id: string;
  patientName: string;
  petName: string;
  petType: string;
  appointmentDate: string;
  appointmentTime: string;
  reason: string;
  status: 'pending' | 'confirmed' | 'cancelled';
  phoneNumber: string;
}

export type RootStackParamList = {
  Login: undefined;
  SignUp: undefined;
  Onboarding: undefined;
  ProfileSetup: undefined;
  Dashboard: undefined;
  ProfileEdit: undefined;
};

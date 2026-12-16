import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RouteProp } from '@react-navigation/native';
import type { HabitRef } from '../services/stats/types';

export type RootStackParamList = {
  Splash: undefined;
  Auth: undefined;
  Login:undefined;
  SignUp:undefined;
  ForgotPassword:undefined;
  WakeUpTime:undefined;
  ReflectionTime:undefined;
  Dashboard: undefined;
  CreateHabit: undefined;
  CreateRegularHabit:{ habitName?: string; habitMasterId?:string | number; habitData?:any } | undefined;
  CreateOneTimeHabit: { habitName?: string; habitMasterId?:string | number; habitData?:any } | undefined;
  CategoryHabitsList: {
    categoryId: string | number;
    categoryName: string;
  };
  Stats: undefined;
  Profile: undefined;
  EditProfile:undefined;
  AllHabits: undefined;
  Notifications: undefined;
  Settings: undefined;
  Subscription: undefined;
  AddWidget: undefined;
  HabitDetails: {
   habitData?:any
  };
  ChangePassword: undefined;
  Help: undefined;
  LanguageSelector:undefined;
  SelectLanguage: undefined;
  // Stats Pro screens (added with the Stats redesign)
  StatsHabitDetail: { habit: HabitRef };
  YearHeatmap: undefined;
  ReportCard: undefined;
  ExportData: undefined;
  // Challenges (entry: Profile)
  Challenges: undefined;
  ChallengeDetail: { id: number; name?: string };
  ChallengeForm: { id?: number };
  ChallengeStats: { id: number; name: string };
  ChallengeParticipants: { id: number; name: string };
  AdminStats: undefined;
};

export type NavigationProps<T extends keyof RootStackParamList> = {
  navigation: NativeStackNavigationProp<RootStackParamList, T>;
  route: RouteProp<RootStackParamList, T>;
};
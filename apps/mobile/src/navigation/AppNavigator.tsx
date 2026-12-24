import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { RootStackParamList } from '../types';
import { WelcomePage } from '../screens/WelcomePage';
import { LoginPage } from '../screens/LoginPage';
import { ExamCodePage } from '../screens/ExamCodePage';
import { ExamVerificationPage } from '../screens/ExamVerificationPage';
import { ExamPage } from '../screens/ExamPage';
import { ExamCompletedPage } from '../screens/ExamCompletedPage';
import { ProfilePage } from '../screens/ProfilePage';

const Stack = createNativeStackNavigator<RootStackParamList>();

export const AppNavigator: React.FC = () => {
  return (
    <NavigationContainer>
      <Stack.Navigator
        initialRouteName="Welcome"
        screenOptions={{ headerShown: false }}
      >
        <Stack.Screen name="Welcome" component={WelcomePage} />
        <Stack.Screen name="Login" component={LoginPage} />
        <Stack.Screen name="ExamCode" component={ExamCodePage} />
        <Stack.Screen
          name="ExamVerification"
          component={ExamVerificationPage}
        />
        <Stack.Screen name="Exam" component={ExamPage} />
        <Stack.Screen name="ExamCompleted" component={ExamCompletedPage} />
        <Stack.Screen name="Profile" component={ProfilePage} />
      </Stack.Navigator>
    </NavigationContainer>
  );
};
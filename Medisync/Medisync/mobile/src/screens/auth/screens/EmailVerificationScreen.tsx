import React from 'react';
import { View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { 
  ScreenLayout, 
  ContentSection, 
  Typography, 
  Button, 
  LinkButton,
  GsPharmaLogo
} from '../sharedUI';

export default function EmailVerificationScreen() {
  const navigation = useNavigation();

  return (
    <ScreenLayout variant="auth">
      <ContentSection variant="header" spacing="medium">
        <View style={{ alignItems: 'center', marginBottom: 24 }}>
          <GsPharmaLogo size={60} />
        </View>
        <Typography variant="h2" color="primary" align="center" style={{ fontWeight: '800', fontSize: 24 }}>
          Check Your Email
        </Typography>
        <Typography variant="subtitle" color="secondary" align="center" style={{ marginTop: 8 }}>
          We've sent a verification link to your email address.
        </Typography>
      </ContentSection>
      
      <ContentSection variant="form" spacing="medium" style={{ 
        backgroundColor: 'rgba(255, 255, 255, 0.9)', 
        borderRadius: 28, 
        paddingHorizontal: 24, 
        paddingVertical: 32,
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.6)',
        shadowColor: '#1e293b',
        shadowOffset: { width: 0, height: 12 },
        shadowOpacity: 0.08,
        shadowRadius: 24,
        elevation: 4,
      }}>
        <Typography variant="body" color="muted" align="center" style={{ marginBottom: 24, lineHeight: 22 }}>
          Click the link in your email to verify your account and complete the registration process.
        </Typography>

        <Button 
          title="Go to Login" 
          onPress={() => navigation.navigate('Login')}
        />
        <LinkButton 
          title="Resend Email" 
          variant="secondary"
          onPress={() => navigation.navigate('ResendVerification')}
          style={{ marginTop: 12 }}
        />
      </ContentSection>
      
      <ContentSection variant="footer" spacing="medium">
        <Typography variant="caption" color="muted" align="center">
          Didn't receive the email? Check your spam folder or try resending.
        </Typography>
      </ContentSection>
    </ScreenLayout>
  );
}

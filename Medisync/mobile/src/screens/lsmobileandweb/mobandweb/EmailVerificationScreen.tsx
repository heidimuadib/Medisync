import React from 'react';
import { 
  ScreenLayout, 
  ContentSection, 
  Typography, 
  Icon, 
  Button, 
  LinkButton 
} from '../sharedUI';

export default function EmailVerificationScreen() {
  return (
    <ScreenLayout variant="auth">
      <ContentSection variant="icon" spacing="large">
        <Icon emoji="📧" size="medium" />
      </ContentSection>
      
      <ContentSection variant="header" spacing="large">
        <Typography variant="h2" color="primary" align="center">
          Check Your Email
        </Typography>
        <Typography variant="subtitle" color="secondary" align="center">
          We've sent a verification link to your email address.
        </Typography>
        <Typography variant="body" color="muted" align="center">
          Click the link in your email to verify your account and complete the registration process.
        </Typography>
      </ContentSection>
      
      <ContentSection variant="actions" spacing="large">
        <Button 
          title="Go to Login" 
          onPress={() => {/* navigation logic */}}
        />
        <LinkButton 
          title="Resend Email" 
          variant="secondary"
          onPress={() => {/* resend logic */}}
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

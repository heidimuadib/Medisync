import { useState } from 'react';

export interface AuthFormData {
  email: string;
  password?: string;
  confirmPassword?: string;
  verificationCode?: string;
}

export interface AuthFormState {
  email: string;
  password: string;
  confirmPassword: string;
  verificationCode: string;
  showPassword: boolean;
  showConfirmPassword: boolean;
}

export type AuthFormType = 'login' | 'register' | 'forgot-password' | 'reset-password';

export const useAuthForm = (type: AuthFormType) => {
  const [formState, setFormState] = useState<AuthFormState>({
    email: '',
    password: '',
    confirmPassword: '',
    verificationCode: '',
    showPassword: false,
    showConfirmPassword: false,
  });

  const updateField = (field: keyof AuthFormState, value: string | boolean) => {
    setFormState(prev => ({ ...prev, [field]: value }));
  };

  const togglePasswordVisibility = () => {
    setFormState(prev => ({ ...prev, showPassword: !prev.showPassword }));
  };

  const toggleConfirmPasswordVisibility = () => {
    setFormState(prev => ({ ...prev, showConfirmPassword: !prev.showConfirmPassword }));
  };

  const validateForm = (): string | null => {
    if (!formState.email) {
      return 'Email is required';
    }

    if (type === 'login' || type === 'register' || type === 'reset-password') {
      if (!formState.password) {
        return 'Password is required';
      }
    }

    if (type === 'register' || type === 'reset-password') {
      if (formState.password !== formState.confirmPassword) {
        return 'Passwords do not match';
      }
      if (formState.password.length < 6) {
        return 'Password must be at least 6 characters long';
      }
    }

    if (type === 'register' && !formState.verificationCode) {
      return 'Verification code is required';
    }

    return null;
  };

  const getFormData = (): AuthFormData => {
    const data: AuthFormData = { email: formState.email };
    
    if (formState.password) data.password = formState.password;
    if (formState.confirmPassword) data.confirmPassword = formState.confirmPassword;
    if (formState.verificationCode) data.verificationCode = formState.verificationCode;
    
    return data;
  };

  const resetForm = () => {
    setFormState({
      email: '',
      password: '',
      confirmPassword: '',
      verificationCode: '',
      showPassword: false,
      showConfirmPassword: false,
    });
  };

  return {
    formState,
    updateField,
    togglePasswordVisibility,
    toggleConfirmPasswordVisibility,
    validateForm,
    getFormData,
    resetForm,
  };
};










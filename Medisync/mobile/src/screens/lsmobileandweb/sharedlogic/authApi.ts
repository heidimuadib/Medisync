import axios from 'axios';
import { getApiUrl } from '../../../utils/networkConfig';

export type InitiateSignupResponse = { message: string };
export type VerifyEmailResponse = { message: string };
export type CompleteSignupResponse = { message: string };
export type GenericResponse = { message: string };

export async function initiateSignupRequest(email: string): Promise<InitiateSignupResponse> {
  const response = await axios.post(getApiUrl('/auth/initiate-signup'), { email });
  return response.data as InitiateSignupResponse;
}

export async function verifyEmailRequest(token: string): Promise<VerifyEmailResponse> {
  const response = await axios.post(getApiUrl('/auth/verify-email'), { token });
  return response.data as VerifyEmailResponse;
}

export async function completeSignupRequest(token: string, password: string): Promise<CompleteSignupResponse> {
  const response = await axios.post(getApiUrl('/auth/complete-signup'), { token, password });
  return response.data as CompleteSignupResponse;
}

export async function resendVerificationRequest(email: string): Promise<GenericResponse> {
  const response = await axios.post(getApiUrl('/auth/resend-verification'), { email });
  return response.data as GenericResponse;
}

export async function requestPasswordResetRequest(email: string): Promise<void> {
  await axios.post(getApiUrl('/auth/forgot-password'), { email });
}

export async function resetPasswordRequest(token: string, newPassword: string): Promise<void> {
  await axios.post(getApiUrl('/auth/reset-password'), { token, newPassword });
}



import { Language } from '@/types/pos';
import { AUTH_COPY_ET } from './authCopy.et';

export interface AuthCopy {
  signIn: string; register: string; welcome: string; signInOwner: string; signInHelper: string;
  shopName: string; location: string; ownerName: string; phone: string;
  password: string; confirmPassword: string; ownerPin: string; helperPin: string;
  signInButton: string; helperSignInButton: string; registerButton: string; demoButton: string;
  invalidPhone: string; required: string; passwordMismatch: string; weakPassword: string; pinConflict: string;
  invalidCredentials: string; accountExists: string; accountNotVerified: string;
  ownerRecovery: string; staffRecovery: string; passwordVerify: string; otpVerifyMode: string; passwordVerifyMode: string;
  newPin: string; resetPin: string; pinUpdated: string; staffManagement: string; resetCashierPin: string;
  signOut: string; close: string; otpTitleReg: string; otpTitleDevice: string; otpLinkStep: string;
  otpOpenBot: string; otpSendBtn: string; otpVerifyBtn: string; otpSentMsg: string;
  otpCodePh: string; otpInvalid: string; copyCode: string; back: string;
}

export const AUTH_COPY: Record<Language, AuthCopy> = {
  ...AUTH_COPY_ET,
  en: {
    signIn: 'Sign In',
    register: 'Register New Shop',
    welcome: 'Welcome to Suq Smart',
    signInOwner: 'Owner (Password)',
    signInHelper: 'Helper (4-Digit PIN)',
    shopName: 'Shop name',
    location: 'City / Sub-city',
    ownerName: 'Owner name',
    phone: 'Shop phone (09... / 07...)',
    password: 'Password (min 8 chars)',
    confirmPassword: 'Confirm password',
    ownerPin: '4-digit Owner PIN',
    helperPin: '4-digit Helper PIN',
    signInButton: 'Sign in as Owner',
    helperSignInButton: 'Sign in as Helper',
    registerButton: 'Create shop & verify via Telegram',
    demoButton: 'Try Live Demo',
    invalidPhone: 'Enter a valid Ethiopian phone number (09... or 07...)',
    required: 'Please complete all required fields',
    passwordMismatch: 'Passwords do not match',
    weakPassword: 'Password must be 8+ characters with uppercase, lowercase, and a number',
    pinConflict: 'Helper PIN must differ from Owner PIN',
    invalidCredentials: 'Phone number or credentials are incorrect',
    accountExists: 'An account already uses this phone number or device',
    accountNotVerified: 'Account is not verified yet. Complete Telegram OTP verification below.',
    ownerRecovery: 'Verify your Password or Telegram OTP to set a new Owner PIN.',
    staffRecovery: 'Please contact your Shop Owner to reset your Helper PIN.',
    passwordVerify: 'Password',
    otpVerifyMode: 'Telegram OTP',
    passwordVerifyMode: 'Password',
    newPin: 'New 4-digit PIN',
    resetPin: 'Reset PIN & Unlock',
    pinUpdated: 'PIN updated!',
    staffManagement: 'Security & Staff Access',
    resetCashierPin: 'Reset Helper PIN',
    signOut: 'Sign out',
    close: 'Close',
    otpTitleReg: 'Verify Registration via Telegram OTP',
    otpTitleDevice: 'Unrecognized Device Verification',
    otpLinkStep: 'Open the Telegram Bot, tap /start and share your phone number, or send this one-time link token:',
    otpOpenBot: 'Open Telegram Bot',
    otpSendBtn: 'Send 6-Digit OTP via Telegram',
    otpVerifyBtn: 'Verify OTP & Sign In',
    otpSentMsg: 'A 6-digit OTP has been sent to your linked Telegram chat.',
    otpCodePh: '6-digit OTP code',
    otpInvalid: 'Enter a valid 6-digit OTP code',
    copyCode: 'Copy Token',
    back: 'Back',
  },
};

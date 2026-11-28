import { Language } from '@/types/pos';

export interface AuthCopy {
  signIn: string;
  register: string;
  welcome: string;
  shopName: string;
  location: string;
  ownerName: string;
  identifier: string;
  password: string;
  confirmPassword: string;
  ownerPin: string;
  referralCode: string;
  signInButton: string;
  registerButton: string;
  demoButton: string;
  demoNote: string;
  invalidIdentifier: string;
  required: string;
  passwordMismatch: string;
  weakPassword: string;
  invalidCredentials: string;
  accountExists: string;
  ownerRecovery: string;
  staffRecovery: string;
  passwordVerify: string;
  newPin: string;
  resetPin: string;
  pinUpdated: string;
  resetDisabled: string;
  staffManagement: string;
  resetCashierPin: string;
  signOut: string;
  close: string;
}

export const AUTH_COPY: Record<Language, AuthCopy> = {
  am: {
    signIn: 'ግባ',
    register: 'አዲስ ሱቅ መዝግብ',
    welcome: 'ወደ ሱቅ ስማርት እንኳን ደህና መጡ',
    shopName: 'የሱቅ ስም',
    location: 'አካባቢ / ከተማ',
    ownerName: 'የባለቤት ስም',
    identifier: 'ኢሜይል ወይም ስልክ',
    password: 'የመለያ ይለፍ ቃል',
    confirmPassword: 'ይለፍ ቃሉን እንደገና ያስገቡ',
    ownerPin: 'የባለቤት 4 አሃዝ PIN',
    referralCode: 'የግብዣ ኮድ (አማራጭ)',
    signInButton: 'ወደ ሱቅዎ ይግቡ',
    registerButton: 'ሱቅ ይፍጠሩ',
    demoButton: 'የቀጥታ ዴሞ ይሞክሩ (ምዝገባ አያስፈልግም)',
    demoNote: 'የሙከራ ሱቅ ብቻ — ከእውነተኛ መለያዎ የተለየ ነው።',
    invalidIdentifier: 'ትክክለኛ ኢሜይል ወይም የኢትዮጵያ ስልክ ያስገቡ',
    required: 'እባክዎ ሁሉንም የሚያስፈልጉ መረጃዎች ያስገቡ',
    passwordMismatch: 'የይለፍ ቃሎቹ አይዛመዱም',
    weakPassword: 'ይለፍ ቃሉ ቢያንስ 10 ቁምፊዎች መሆን አለበት',
    invalidCredentials: 'ኢሜይል/ስልክ ወይም ይለፍ ቃሉ ትክክል አይደለም',
    accountExists: 'ይህን ኢሜይል፣ ስልክ ወይም መሣሪያ የሚጠቀም መለያ አለ',
    ownerRecovery: 'የባለቤት PIN ለመቀየር የሱቅ መለያ ይለፍ ቃልዎን ያረጋግጡ።',
    staffRecovery: 'የካሳሽ PIN እንዲቀይር የሱቅ ባለቤትን ያነጋግሩ።',
    passwordVerify: 'የሱቅ መለያ ይለፍ ቃል',
    newPin: 'አዲስ ባለ 4 አሃዝ PIN',
    resetPin: 'PIN ቀይር',
    pinUpdated: 'PIN ተቀይሯል — አሁን ይግቡ',
    resetDisabled: 'የዴሞ ሁነታ ውስጥ PIN መቀየር አይቻልም',
    staffManagement: 'የሰራተኞች አስተዳደር',
    resetCashierPin: 'የካሳሽ PIN ዳግም አዘጋጅ',
    signOut: 'ውጣ',
    close: 'ዝጋ',
  },
  om: {
    signIn: 'Seeni',
    register: 'Suuq Haaraa Galmeessi',
    welcome: 'Baga gara Suq Smart dhuftan',
    shopName: 'Maqaa suuqii',
    location: 'Bakka / Magaalaa',
    ownerName: 'Maqaa abbaa suuqii',
    identifier: 'Imeelii ykn bilbila',
    password: 'Jecha darbii herregaa',
    confirmPassword: 'Jecha darbii irra deebiʼi',
    ownerPin: 'PIN abbaa dijiitii 4',
    referralCode: 'Koodii affeerraa (filannoo)',
    signInButton: 'Suuqii kee seeni',
    registerButton: 'Suuqii uumi',
    demoButton: 'Demo kallattii yaali (Galmeen hin barbaachisu)',
    demoNote: 'Suuqii yaalii qofa — herrega kee irraa adda.',
    invalidIdentifier: 'Imeelii ykn bilbila Itoophiyaa sirrii galchi',
    required: 'Maaloo odeeffannoo barbaachisu hunda guuti',
    passwordMismatch: 'Jechoonni darbii wal hin siman',
    weakPassword: 'Jecha darbii yoo xiqqaate qubee 10 qabaachuu qaba',
    invalidCredentials: 'Imeelii/bilbila ykn jechi darbii sirrii miti',
    accountExists: 'Herregni imeelii, bilbila ykn meeshaa kana fayyadamu jira',
    ownerRecovery: 'PIN abbaa jijjiiruuf jecha darbii herrega suuqii mirkaneessi.',
    staffRecovery: 'PIN kaashierii akka jijjiiru abbaa suuqii qunnami.',
    passwordVerify: 'Jecha darbii herrega suuqii',
    newPin: 'PIN haaraa dijiitii 4',
    resetPin: 'PIN jijjiiri',
    pinUpdated: 'PIN haaromfameera — amma seeni',
    resetDisabled: 'PIN haquu/demo keessatti jijjiiruun hin dandaʼamu',
    staffManagement: 'Bulchiinsa hojjettootaa',
    resetCashierPin: 'PIN kaashierii haaromsi',
    signOut: 'Baʼi',
    close: 'Cufi',
  },
  ti: {
    signIn: 'እቶ',
    register: 'ሓድሽ ዱኳን መዝግብ',
    welcome: 'ናብ ሱቅ ስማርት እንቋዕ ብደሓን መጻእኩም',
    shopName: 'ስም ዱኳን',
    location: 'ቦታ / ከተማ',
    ownerName: 'ስም ዋና',
    identifier: 'ኢመይል ወይ ስልኪ',
    password: 'መሕለፊ ቃል መለያ',
    confirmPassword: 'መሕለፊ ቃል ደጊምካ ኣእቱ',
    ownerPin: '4 ኣሃዝ PIN ዋና',
    referralCode: 'ኮድ ዕድመ (ኣማራጺ)',
    signInButton: 'ናብ ዱኳንካ እቶ',
    registerButton: 'ዱኳን ፍጠር',
    demoButton: 'ቀጥታ ዴሞ ፈትን (ምዝገባ ኣየድልን)',
    demoNote: 'ናይ ፈተነ ዱኳን ጥራይ — ካብ መለያኻ ዝተፈልየ።',
    invalidIdentifier: 'ቅኑዕ ኢመይል ወይ ናይ ኢትዮጵያ ስልኪ ኣእቱ',
    required: 'በጃኹም ኩሉ ዘድሊ ሓበሬታ ኣእትዉ',
    passwordMismatch: 'መሕለፊ ቃላት ኣይተሰማምዑን',
    weakPassword: 'መሕለፊ ቃል እንተወሓደ 10 ፊደላት ክህልዎ ኣለዎ',
    invalidCredentials: 'ኢመይል/ስልኪ ወይ መሕለፊ ቃል ጌጋ እዩ',
    accountExists: 'ነዚ ኢመይል፣ ስልኪ ወይ መሳርሒ ዝጥቀም መለያ ኣሎ',
    ownerRecovery: 'PIN ዋና ንምቕያር መሕለፊ ቃል መለያ ዱኳን ኣረጋግጽ።',
    staffRecovery: 'PIN ካሳሺር ንኽቕይር ንዋና ዱኳን ሕተት።',
    passwordVerify: 'መሕለፊ ቃል መለያ ዱኳን',
    newPin: 'ሓድሽ 4 ኣሃዝ PIN',
    resetPin: 'PIN ቀይር',
    pinUpdated: 'PIN ተቐይሩ — ሕጂ እቶ',
    resetDisabled: 'ኣብ ዴሞ ሁነታ PIN ምቕያር ኣይከኣልን',
    staffManagement: 'ምሕደራ ሰራሕተኛታት',
    resetCashierPin: 'PIN ካሳሺር ዳግም ኣዳሉ',
    signOut: 'ውጻእ',
    close: 'ዕጸው',
  },
  en: {
    signIn: 'Sign In',
    register: 'Register New Shop',
    welcome: 'Welcome to Suq Smart',
    shopName: 'Shop name',
    location: 'Location / city',
    ownerName: 'Owner name',
    identifier: 'Email or phone',
    password: 'Account password',
    confirmPassword: 'Confirm password',
    ownerPin: '4-digit Owner PIN',
    referralCode: 'Referral code (optional)',
    signInButton: 'Sign in to your shop',
    registerButton: 'Create shop',
    demoButton: 'Try Live Demo (No Sign-Up)',
    demoNote: 'Sandbox shop only — isolated from your account.',
    invalidIdentifier: 'Enter a valid email address or Ethiopian phone number',
    required: 'Please complete all required fields',
    passwordMismatch: 'Passwords do not match',
    weakPassword: 'Password must be at least 10 characters',
    invalidCredentials: 'Email/phone or password is incorrect',
    accountExists: 'An account already uses this email, phone, or device',
    ownerRecovery: 'Verify your Shop Account Password to reset the Owner PIN.',
    staffRecovery: 'Please contact your Shop Owner to reset your cashier PIN.',
    passwordVerify: 'Shop Account Password',
    newPin: 'New 4-digit PIN',
    resetPin: 'Reset PIN',
    pinUpdated: 'PIN updated — unlock now',
    resetDisabled: 'PIN reset is disabled in Demo Mode',
    staffManagement: 'Staff Management',
    resetCashierPin: 'Reset Cashier PIN',
    signOut: 'Sign out',
    close: 'Close',
  },
};

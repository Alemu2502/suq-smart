'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Language, ShopProfile, ToastType, UserRole } from '@/types/pos';
import { t } from '@/i18n/translations';
import { idbGetMeta, idbSetMeta } from '@/db/idbStorage';
import { getOrCreateDeviceId, pullCloudStateIntoIdb } from '@/db/syncEngine';
import {
  createPasswordRecord,
  createPinRecord,
  getPasswordRecordKey,
  getPinRecordKey,
  migrateLegacyPinMetadata,
} from '@/utils/pinCrypto';
import { registerShopAccount, signInHelperAccount, signInShop, signOutShop, verifyOtpCode } from '@/services/authClient';
import { isDemoShop, migrateLegacyDemoShop, seedDemoShop } from '@/utils/demoSeed';
import { OtpChallengeState } from '@/components/pos/OtpVerifyPanel';
import { RegistrationDetails } from '@/components/pos/ShopRegisterForm';

export function useShopSession(
  lang: Language,
  setLang: (next: Language) => void,
  reloadStore: () => Promise<void>,
  resetTab: () => void,
  notify: (msg: string, type?: ToastType) => void
) {
  const router = useRouter();
  const [hydrated, setHydrated] = useState(false);
  const [shop, setShop] = useState<ShopProfile | null>(null);
  const [role, setRole] = useState<UserRole | null>(null);
  const [demoLoading, setDemoLoading] = useState(false);
  const [otpChallenge, setOtpChallenge] = useState<OtpChallengeState | null>(null);
  const lockRedirectedRef = useRef(false);

  useEffect(() => {
    let active = true;
    Promise.all([
      idbGetMeta<ShopProfile>('shop_profile'),
      idbGetMeta<Language>('ui_lang'),
      idbGetMeta<UserRole>('active_session_role'),
    ])
      .then(async ([savedShop, savedLang, savedRole]) => {
        if (!active) return;
        if (savedShop && isDemoShop(savedShop)) {
          setShop(await migrateLegacyDemoShop(savedShop));
        } else if (savedShop) {
          await migrateLegacyPinMetadata(savedShop.id);
          setShop(savedShop);
        }
        if (savedLang) setLang(savedLang);
        if (savedRole) setRole(savedRole);
      })
      .catch(() => {
        if (active) notify('Could not load saved shop data', 'error');
      })
      .finally(() => {
        if (active) setHydrated(true);
      });
    return () => { active = false; };
  }, [notify, setLang]);

  useEffect(() => {
    if (hydrated && shop && !role && !lockRedirectedRef.current) {
      lockRedirectedRef.current = true;
      router.replace('/lock');
    }
  }, [hydrated, role, router, shop]);

  const completeEntry = useCallback(async (
    signedInShop: ShopProfile,
    entryRole: UserRole = 'owner',
    creds?: { password?: string; ownerPin?: string; helperPin?: string }
  ) => {
    const writes: Promise<unknown>[] = [
      idbSetMeta('shop_profile', signedInShop),
      idbSetMeta('active_session_role', entryRole),
    ];
    if (creds?.ownerPin) writes.push(idbSetMeta(getPinRecordKey(signedInShop.id, 'owner'), await createPinRecord(creds.ownerPin)));
    if (creds?.helperPin) writes.push(idbSetMeta(getPinRecordKey(signedInShop.id, 'helper'), await createPinRecord(creds.helperPin)));
    if (creds?.password) writes.push(idbSetMeta(getPasswordRecordKey(signedInShop.id), await createPasswordRecord(creds.password)));
    await Promise.all(writes);
    await pullCloudStateIntoIdb(signedInShop.id).catch(() => null);
    await reloadStore();
    lockRedirectedRef.current = false;
    setOtpChallenge(null);
    setShop(signedInShop);
    setRole(entryRole);
    resetTab();
  }, [reloadStore, resetTab]);

  const handleRegister = async (details: RegistrationDetails) => {
    const deviceId = await getOrCreateDeviceId();
    const res = await registerShopAccount({ ...details, deviceId, language: lang });
    setOtpChallenge({
      purpose: 'register', shopId: res.shop.id, identifier: details.phone,
      telegramLinked: false, otpSent: false, linkToken: res.linkToken, botUsername: res.botUsername,
      passwordForLocal: details.password, ownerPinForLocal: details.ownerPin, helperPinForLocal: details.helperPin,
    });
  };

  const handleSignIn = async (identifier: string, password: string) => {
    const deviceId = await getOrCreateDeviceId();
    const res = await signInShop(identifier, password, deviceId);
    if (res.requiresDeviceOtp) {
      setOtpChallenge({
        purpose: res.purpose, shopId: res.shopId, identifier,
        telegramLinked: res.telegramLinked, otpSent: res.otpSent, linkToken: res.linkToken,
        botUsername: res.botUsername, passwordForLocal: password,
      });
      return;
    }
    await completeEntry(res.shop, 'owner', { password });
  };

  const handleSignInHelper = async (identifier: string, pin: string) => {
    const deviceId = await getOrCreateDeviceId();
    const res = await signInHelperAccount(identifier, pin, deviceId);
    await completeEntry(res.shop, 'helper', { helperPin: pin });
  };

  const handleVerifyOtp = async (code: string) => {
    if (!otpChallenge) return;
    const deviceId = await getOrCreateDeviceId();
    const res = await verifyOtpCode({
      shopId: otpChallenge.shopId, identifier: otpChallenge.identifier,
      purpose: otpChallenge.purpose, code, deviceId,
    });
    await completeEntry(res.shop, 'owner', {
      password: otpChallenge.passwordForLocal,
      ownerPin: otpChallenge.ownerPinForLocal,
      helperPin: otpChallenge.helperPinForLocal,
    });
    notify(t(lang, 'savedSuccess'), 'success');
  };

  const handleLockScreen = () => {
    lockRedirectedRef.current = true;
    setRole(null);
    void idbSetMeta('active_session_role', null);
    router.push('/lock');
  };

  const handleSignOut = async () => {
    if (!shop?.isDemo) await signOutShop().catch(() => undefined);
    await Promise.all([idbSetMeta('shop_profile', null), idbSetMeta('active_session_role', null)]);
    lockRedirectedRef.current = false;
    setOtpChallenge(null);
    setShop(null);
    setRole(null);
  };

  const handleLaunchDemo = async () => {
    setDemoLoading(true);
    try {
      const demoShop = await seedDemoShop();
      await Promise.all([idbSetMeta('active_session_role', 'owner'), reloadStore()]);
      lockRedirectedRef.current = false;
      setOtpChallenge(null);
      setShop(demoShop);
      setRole('owner');
      resetTab();
      notify(t(lang, 'demoLoaded'), 'success');
    } finally {
      setDemoLoading(false);
    }
  };

  return {
    hydrated, shop, role, demoLoading, otpChallenge, setOtpChallenge,
    handleRegister, handleSignIn, handleSignInHelper, handleVerifyOtp,
    handleLockScreen, handleSignOut, handleLaunchDemo,
  };
}

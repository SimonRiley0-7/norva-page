import { useEffect } from 'react';
import LiquidGlassSignIn from '../components/ui/liquid-glass-sign-in';
import { supabase } from '../lib/supabase';

export function LoginPage({ onSuccess }: { onSuccess: () => void }) {
  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) onSuccess();
    });
  }, [onSuccess]);

  const handleOAuth = async (provider: 'google' | 'github') => {
    if (!supabase) {
      throw new Error('Supabase is not configured yet.');
    }
    const nextPath = sessionStorage.getItem('norva_post_login_redirect') || '/app';
    const { error } = await supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: `${window.location.origin}${nextPath}`,
      },
    });
    if (error) throw new Error(error.message);
  };

  const handleSubmit = async ({
    email,
    password,
  }: {
    email: string;
    password: string;
  }) => {
    if (!supabase) {
      throw new Error('Supabase is not configured yet.');
    }

    // 1. Try signing in first
    const signInRes = await supabase.auth.signInWithPassword({ email, password });
    if (!signInRes.error) {
      setTimeout(onSuccess, 550);
      return { confirmationRequired: false };
    }

    // 2. If invalid credentials, check if this is a brand-new user and create their account
    const msg = signInRes.error.message.toLowerCase();
    if (msg.includes('invalid login credentials')) {
      const signUpRes = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/app`,
        },
      });

      if (signUpRes.error) {
        if (signUpRes.error.message.toLowerCase().includes('already registered')) {
          throw new Error('Incorrect password for this email.');
        }
        throw new Error(signUpRes.error.message);
      }

      // When email confirmation is enabled and user already exists, Supabase returns empty identities
      if (signUpRes.data.user && signUpRes.data.user.identities?.length === 0) {
        throw new Error('Incorrect password for this email.');
      }

      if (signUpRes.data.session) {
        setTimeout(onSuccess, 550);
        return { confirmationRequired: false };
      }

      return { confirmationRequired: true };
    }

    throw new Error(signInRes.error.message);
  };

  return <LiquidGlassSignIn product="Norva" onOAuth={handleOAuth} onSubmit={handleSubmit} />;
}

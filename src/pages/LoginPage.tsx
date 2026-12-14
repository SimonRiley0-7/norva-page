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
    const { error } = await supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: `${window.location.origin}/app`,
      },
    });
    if (error) throw new Error(error.message);
  };

  const handleSubmit = async ({
    mode,
    fullName,
    email,
    password,
  }: {
    mode: 'signup' | 'signin';
    fullName?: string;
    email: string;
    password: string;
  }) => {
    if (!supabase) {
      throw new Error('Supabase is not configured yet.');
    }

    if (mode === 'signup') {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: fullName || '' },
          emailRedirectTo: `${window.location.origin}/app`,
        },
      });
      if (error) throw new Error(error.message);
      if (data.session) {
        setTimeout(onSuccess, 550);
        return { confirmationRequired: false };
      }
      return { confirmationRequired: true };
    }

    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw new Error(error.message);
    setTimeout(onSuccess, 550);
    return { confirmationRequired: false };
  };

  return <LiquidGlassSignIn product="Norva" onOAuth={handleOAuth} onSubmit={handleSubmit} />;
}

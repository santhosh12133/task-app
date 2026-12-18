import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowRight, Sparkles } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import Input from '../components/ui/Input';
import Button from '../components/ui/Button';
import FieldError from '../components/ui/FieldError';

async function loadGoogleScript(clientId) {
  if (!clientId || window.google?.accounts?.id) return;

  await new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = resolve;
    script.onerror = reject;
    document.head.appendChild(script);
  });
}

const schema = z.object({
  name: z.string().trim().max(80).optional(),
  email: z.string().trim().email('Enter a valid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});

export default function AuthPage({ onSignIn, onSignUp, onGoogleLogin, onForgotPassword, loading, notice }) {
  const [mode, setMode] = useState('login');
  const [googleReady, setGoogleReady] = useState(false);
  const googleButtonRef = useRef(null);
  const form = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      name: '',
      email: '',
      password: '',
    },
  });

  useEffect(() => {
    const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
    if (!clientId) return;

    let active = true;
    loadGoogleScript(clientId)
      .then(() => {
        if (!active || !window.google?.accounts?.id) return;
        try {
          window.google.accounts.id.initialize({
            client_id: clientId,
            callback: (res) => {
              onGoogleLogin({ idToken: res.credential });
            },
          });

          if (googleButtonRef.current) {
            window.google.accounts.id.renderButton(googleButtonRef.current, { theme: 'outline', size: 'large' });
          }
          setGoogleReady(true);
        } catch {
          setGoogleReady(false);
        }
      })
      .catch(() => { if (active) setGoogleReady(false); });
    return () => { active = false; };
  }, [onGoogleLogin]);

  async function submit(values) {
    if (mode === 'signup' && (values.name?.trim().length || 0) < 2) {
      form.setError('name', { message: 'Enter at least two characters for your name' });
      return;
    }

    if (mode === 'login') {
      await onSignIn({ email: values.email, password: values.password });
      return;
    }
    await onSignUp({ name: values.name.trim(), email: values.email, password: values.password });
  }

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
        delayChildren: 0.1,
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.6, ease: [0.34, 1.56, 0.64, 1] },
    },
  };

  return (
    <div className="relative min-h-screen flex items-center justify-center overflow-hidden bg-bg px-4 py-8 text-text sm:px-6 lg:px-8">
      {/* Animated background gradients (subtle) */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-accent/5 rounded-full blur-3xl animate-pulse-slow" />
        <div
          className="absolute bottom-0 right-1/4 w-80 h-80 bg-accent/3 rounded-full blur-3xl animate-pulse-slow"
          style={{ animationDelay: '1s' }}
        />
      </div>

      <motion.main variants={containerVariants} initial="hidden" animate="visible"
        className="relative grid w-full max-w-4xl items-center gap-8 md:grid-cols-2 md:gap-16">
        <motion.div variants={itemVariants}>
          <p className="mb-5 flex items-center gap-2 font-semibold text-accent"><Sparkles aria-hidden="true" /> Orion</p>
          <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
            {mode === 'login' ? 'Welcome back' : 'Create your workspace'}
          </h1>
          <p className="mt-4 text-muted">Keep your tasks, notes and daily schedule together.</p>
        </motion.div>
        <motion.div variants={itemVariants} className="rounded-3xl border border-line bg-panel p-6 shadow-glass sm:p-8">
          <form className="space-y-4" onSubmit={form.handleSubmit(submit)} noValidate>
            {mode === 'signup' && (
              <div>
                <label htmlFor="name">Full name</label>
                <Input id="name" autoComplete="name" {...form.register('name')} />
                <FieldError message={form.formState.errors.name?.message} />
              </div>
            )}
            <div>
              <label htmlFor="email">Email</label>
              <Input id="email" type="email" autoComplete="email" {...form.register('email')} />
              <FieldError message={form.formState.errors.email?.message} />
            </div>
            <div>
              <label htmlFor="password">Password</label>
              <Input id="password" type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} {...form.register('password')} />
              <FieldError message={form.formState.errors.password?.message} />
            </div>
            {mode === 'login' && (
              <button type="button" className="text-sm text-accent" onClick={async () => {
                if (await form.trigger('email')) await onForgotPassword(form.getValues('email'));
              }}>Forgot password?</button>
            )}
            {notice && <p role="status" className="text-sm">{notice}</p>}
            <Button type="submit" className="w-full" disabled={loading || form.formState.isSubmitting}>
              {mode === 'login' ? 'Log in' : 'Create account'} <ArrowRight size={16} aria-hidden="true" />
            </Button>
          </form>
          <div ref={googleButtonRef} className={googleReady ? 'mt-4 flex justify-center' : ''} />
          <p className="mt-5 text-center text-sm">
            {mode === 'login' ? 'New to Orion? ' : 'Already have an account? '}
            <button className="font-semibold text-accent" type="button" onClick={() => {
              form.clearErrors();
              form.resetField('password');
              setMode(mode === 'login' ? 'signup' : 'login');
            }}>{mode === 'login' ? 'Sign up' : 'Log in'}</button>
          </p>
        </motion.div>
      </motion.main>
    </div>
  );
}

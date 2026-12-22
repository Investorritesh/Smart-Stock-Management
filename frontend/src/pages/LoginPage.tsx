import React, { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Boxes, Loader2, Lock, Mail, User as UserIcon, ShieldCheck } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { getApiErrorMessage } from '../services/api';

const loginSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

const registerSchema = z.object({
  fullName: z.string().min(2, 'Full name must be at least 2 characters'),
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});

type LoginFormValues = z.infer<typeof loginSchema>;
type RegisterFormValues = z.infer<typeof registerSchema>;

export const LoginPage: React.FC = () => {
  const { isAuthenticated, login, register: registerUser } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const loginForm = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const registerForm = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { fullName: '', email: '', password: '' },
  });

  if (isAuthenticated) {
    const redirectTo = (location.state as { from?: { pathname?: string } })?.from?.pathname || '/';
    return <Navigate to={redirectTo} replace />;
  }

  const handleLogin = async (values: LoginFormValues) => {
    setErrorMsg('');
    setSubmitting(true);
    try {
      await login(values.email, values.password);
      toast.success('Welcome back', 'Signed in to SmartStock successfully.');
      const redirectTo = (location.state as { from?: { pathname?: string } })?.from?.pathname || '/';
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setErrorMsg(getApiErrorMessage(err, 'Invalid email or password'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegister = async (values: RegisterFormValues) => {
    setErrorMsg('');
    setSubmitting(true);
    try {
      await registerUser(values.fullName, values.email, values.password);
      toast.success('Account created', 'Signed in as EMPLOYEE.');
      navigate('/', { replace: true });
    } catch (err) {
      setErrorMsg(getApiErrorMessage(err, 'Could not create account'));
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (email: string, password: string) => {
    setMode('login');
    setErrorMsg('');
    loginForm.setValue('email', email);
    loginForm.setValue('password', password);
  };

  return (
    <div className="flex min-h-screen bg-slate-950">
      {/* Left branding panel */}
      <div className="relative hidden flex-1 flex-col justify-between overflow-hidden bg-gradient-to-br from-slate-900 via-slate-900 to-indigo-950 p-12 text-white lg:flex">
        <div className="absolute -right-24 -top-24 h-96 w-96 rounded-full bg-indigo-600/20 blur-3xl" />
        <div className="absolute -bottom-32 -left-24 h-96 w-96 rounded-full bg-emerald-500/10 blur-3xl" />

        <div className="relative flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-600 shadow-lg shadow-indigo-900/40">
            <Boxes className="h-6 w-6 text-white" />
          </div>
          <div>
            <p className="text-lg font-bold tracking-tight">SmartStock</p>
            <p className="text-xs font-medium uppercase tracking-widest text-slate-400">
              Enterprise Inventory OS
            </p>
          </div>
        </div>

        <div className="relative max-w-lg">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-indigo-400/30 bg-indigo-500/10 px-3 py-1 text-xs font-medium text-indigo-300">
            <ShieldCheck className="h-3.5 w-3.5" /> Concurrency-Safe Transactional Ledger
          </div>
          <h1 className="text-4xl font-bold leading-tight tracking-tight text-white">
            Real-time inventory control with complete auditability.
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-slate-300">
            Track stock-in, stock-out, and physical adjustments across every SKU. Prevent negative
            inventory with pessimistic row locking, monitor low-stock alerts automatically, and
            inspect immutable movement histories backed by MySQL.
          </p>

          <div className="mt-10 grid grid-cols-3 gap-4 border-t border-slate-800 pt-8">
            <div>
              <p className="text-xl font-bold text-white">ACID</p>
              <p className="mt-0.5 text-xs text-slate-400">Locked stock updates</p>
            </div>
            <div>
              <p className="text-xl font-bold text-white">RBAC</p>
              <p className="mt-0.5 text-xs text-slate-400">Admin, Manager, Staff</p>
            </div>
            <div>
              <p className="text-xl font-bold text-white">100%</p>
              <p className="mt-0.5 text-xs text-slate-400">Immutable history</p>
            </div>
          </div>
        </div>

        <p className="relative text-xs text-slate-500">
          © {new Date().getFullYear()} SmartStock Management System · Spring Boot &amp; React
        </p>
      </div>

      {/* Right auth panel */}
      <div className="flex w-full flex-col items-center justify-center bg-slate-50 px-6 py-12 lg:w-[500px] lg:shrink-0">
        <div className="w-full max-w-sm">
          <div className="mb-8 flex items-center gap-2.5 lg:hidden">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white">
              <Boxes className="h-5 w-5" />
            </div>
            <span className="text-lg font-bold text-slate-900">SmartStock</span>
          </div>

          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            {mode === 'login' ? 'Sign in to your account' : 'Create employee account'}
          </h2>
          <p className="mt-1.5 text-sm text-slate-500">
            {mode === 'login'
              ? 'Enter your credentials to access the inventory console.'
              : 'Register a standard employee account to start recording stock.'}
          </p>

          <div className="mt-6 grid grid-cols-2 rounded-lg bg-slate-200/70 p-1 text-xs font-semibold">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setErrorMsg('');
              }}
              className={`rounded-md py-2 transition ${
                mode === 'login' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setErrorMsg('');
              }}
              className={`rounded-md py-2 transition ${
                mode === 'register' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Register
            </button>
          </div>

          {errorMsg && (
            <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
              {errorMsg}
            </div>
          )}

          {mode === 'login' ? (
            <form onSubmit={loginForm.handleSubmit(handleLogin)} className="mt-6 space-y-4">
              <div>
                <label className="label-text">Email address</label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="email"
                    {...loginForm.register('email')}
                    placeholder="admin@smartstock.com"
                    className="input-field pl-9"
                  />
                </div>
                {loginForm.formState.errors.email && (
                  <p className="mt-1 text-xs text-red-600">{loginForm.formState.errors.email.message}</p>
                )}
              </div>

              <div>
                <label className="label-text">Password</label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="password"
                    {...loginForm.register('password')}
                    placeholder="Enter your password"
                    className="input-field pl-9"
                  />
                </div>
                {loginForm.formState.errors.password && (
                  <p className="mt-1 text-xs text-red-600">{loginForm.formState.errors.password.message}</p>
                )}
              </div>

              <button type="submit" disabled={submitting} className="btn-primary w-full py-2.5">
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                Sign In
              </button>
            </form>
          ) : (
            <form onSubmit={registerForm.handleSubmit(handleRegister)} className="mt-6 space-y-4">
              <div>
                <label className="label-text">Full name</label>
                <div className="relative">
                  <UserIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    {...registerForm.register('fullName')}
                    placeholder="Alex Rivera"
                    className="input-field pl-9"
                  />
                </div>
                {registerForm.formState.errors.fullName && (
                  <p className="mt-1 text-xs text-red-600">{registerForm.formState.errors.fullName.message}</p>
                )}
              </div>

              <div>
                <label className="label-text">Email address</label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="email"
                    {...registerForm.register('email')}
                    placeholder="alex@company.com"
                    className="input-field pl-9"
                  />
                </div>
                {registerForm.formState.errors.email && (
                  <p className="mt-1 text-xs text-red-600">{registerForm.formState.errors.email.message}</p>
                )}
              </div>

              <div>
                <label className="label-text">Password</label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="password"
                    {...registerForm.register('password')}
                    placeholder="Minimum 8 characters"
                    className="input-field pl-9"
                  />
                </div>
                {registerForm.formState.errors.password && (
                  <p className="mt-1 text-xs text-red-600">{registerForm.formState.errors.password.message}</p>
                )}
              </div>

              <button type="submit" disabled={submitting} className="btn-primary w-full py-2.5">
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                Create Account
              </button>
            </form>
          )}

          {/* Dev demo account quick-fill */}
          <div className="mt-8 rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Development Demo Accounts
            </p>
            <div className="mt-2.5 grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => fillDemo('admin@smartstock.com', 'Admin@123')}
                className="rounded-lg border border-indigo-200 bg-indigo-50 px-2 py-1.5 text-[11px] font-semibold text-indigo-700 transition hover:bg-indigo-100"
              >
                Admin
              </button>
              <button
                type="button"
                onClick={() => fillDemo('manager@smartstock.com', 'Manager@123')}
                className="rounded-lg border border-sky-200 bg-sky-50 px-2 py-1.5 text-[11px] font-semibold text-sky-700 transition hover:bg-sky-100"
              >
                Manager
              </button>
              <button
                type="button"
                onClick={() => fillDemo('employee@smartstock.com', 'Employee@123')}
                className="rounded-lg border border-slate-200 bg-slate-100 px-2 py-1.5 text-[11px] font-semibold text-slate-700 transition hover:bg-slate-200"
              >
                Employee
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

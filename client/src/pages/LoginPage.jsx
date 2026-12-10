import { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate, Link } from 'react-router-dom';
import { ShieldCheck, Mail, Lock, Eye, EyeOff, User, BadgeCheck } from 'lucide-react';
import { loginUser, clearAuthError, fetchCurrentUser } from '../redux/slices/authSlice';
import api from '../services/api';
import toast from 'react-hot-toast';

export default function LoginPage({ mode = 'admin' }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { loading, error, isAuthenticated, user } = useSelector((state) => state.auth);

  const [needsSetup, setNeedsSetup] = useState(false);
  const [authTab, setAuthTab] = useState(mode === 'user' ? 'user' : 'admin'); // 'admin' | 'user' | 'setup'
  const isSetupMode = authTab === 'setup';
  const isUserPage = mode === 'user';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [employeeId, setEmployeeId] = useState('EMP-0001');
  const [showPassword, setShowPassword] = useState(false);
  const [submittingSetup, setSubmittingSetup] = useState(false);

  useEffect(() => {
    if (isAuthenticated && user) {
      navigate(user.role === 'super_admin' ? '/admin/dashboard' : '/dashboard', { replace: true });
    }
  }, [isAuthenticated, user, navigate]);

  useEffect(() => {
    api
      .get('/auth/setup-status')
      .then(({ data }) => {
        if (data?.data?.needsSetup) {
          setNeedsSetup(true);
        }
      })
      .catch(() => {});

    return () => {
      dispatch(clearAuthError());
    };
  }, [dispatch]);

  const handleLogin = async (e) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      toast.error('Please enter both email and password');
      return;
    }

    const res = await dispatch(
      loginUser({
        email: email.trim(),
        password,
        portal: isUserPage ? 'user' : 'admin',
      })
    );
    if (loginUser.fulfilled.match(res)) {
      toast.success(`Welcome back, ${res.payload.user.fullName}`);
      const role = res.payload.user.role;
      navigate(role === 'super_admin' ? '/admin/dashboard' : '/dashboard', { replace: true });
    } else {
      toast.error(res.payload || 'Invalid credentials');
    }
  };

  const handleSetupSuperAdmin = async (e) => {
    e.preventDefault();
    if (!fullName.trim() || !email.trim() || password.length < 8) {
      toast.error('Full name, email, and password (min 8 chars) are required');
      return;
    }

    setSubmittingSetup(true);
    try {
      const { data } = await api.post('/auth/setup-super-admin', {
        fullName: fullName.trim(),
        email: email.trim(),
        password,
        employeeId: employeeId.trim() || 'EMP-0001',
      });
      localStorage.setItem('erp_token', data.data.token);
      localStorage.setItem('erp_user', JSON.stringify(data.data.user));
      await dispatch(fetchCurrentUser());
      toast.success('Super Admin account created!');
      navigate('/admin/dashboard', { replace: true });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Setup failed');
    } finally {
      setSubmittingSetup(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F3F4F6] px-4 py-12">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[#008080] text-white shadow-sm">
            <ShieldCheck className="h-7 w-7" />
          </div>
          <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-900">NexusERP</h1>
          <p className="mt-1 text-sm text-slate-500">
            Enterprise Resource & Task Management System
          </p>
        </div>

        <div className="rounded-2xl bg-white p-8 shadow-sm border border-slate-200">
          {!isUserPage && (
            <div className="mb-6 grid grid-cols-2 rounded-lg bg-slate-100 p-1 gap-1">
              <button
                type="button"
                onClick={() => setAuthTab('admin')}
                className={`rounded-md py-2 text-xs font-semibold transition-colors ${
                  authTab === 'admin'
                    ? 'bg-white text-[#008080] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Admin Login
              </button>
              <button
                type="button"
                onClick={() => setAuthTab('setup')}
                className={`rounded-md py-2 text-xs font-semibold transition-colors ${
                  authTab === 'setup'
                    ? 'bg-white text-[#008080] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Sign Up (Admin)
              </button>
            </div>
          )}

          <h2 className="text-lg font-semibold text-slate-900">
            {isUserPage
              ? 'Employee Sign In'
              : authTab === 'setup'
              ? 'Initial Super Admin Setup'
              : 'Super Admin Sign In'}
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            {isUserPage
              ? 'Sign in with the employee credentials created by your Super Admin'
              : authTab === 'setup'
              ? 'Create the first Super Admin account for your organization'
              : 'Sign in with your Super Admin credentials'}
          </p>

          {error && !isSetupMode && (
            <div className="mt-4 rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-xs text-red-700">
              {error}
            </div>
          )}

          <form onSubmit={isSetupMode ? handleSetupSuperAdmin : handleLogin} className="mt-6 space-y-4">
            {isSetupMode && (
              <>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Full Name
                  </label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="System Super Admin"
                      className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-10 pr-3 text-sm text-slate-900 placeholder-slate-400 focus:border-[#008080] focus:outline-none focus:ring-2 focus:ring-[#008080]/20"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Employee ID
                  </label>
                  <div className="relative">
                    <BadgeCheck className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <input
                      type="text"
                      required
                      value={employeeId}
                      onChange={(e) => setEmployeeId(e.target.value)}
                      placeholder="EMP-0001"
                      className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-10 pr-3 text-sm text-slate-900 placeholder-slate-400 focus:border-[#008080] focus:outline-none focus:ring-2 focus:ring-[#008080]/20"
                    />
                  </div>
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@company.com"
                  className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-10 pr-3 text-sm text-slate-900 placeholder-slate-400 focus:border-[#008080] focus:outline-none focus:ring-2 focus:ring-[#008080]/20"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={isSetupMode ? 8 : undefined}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-10 pr-10 text-sm text-slate-900 placeholder-slate-400 focus:border-[#008080] focus:outline-none focus:ring-2 focus:ring-[#008080]/20"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isSetupMode ? submittingSetup : loading}
              className="w-full rounded-lg bg-[#008080] py-2.5 text-sm font-semibold text-white hover:bg-[#006666] transition-colors disabled:opacity-60"
            >
              {isSetupMode
                ? submittingSetup
                  ? 'Creating Super Admin...'
                  : 'Create Super Admin'
                : loading
                ? 'Signing in...'
                : 'Sign In'}
            </button>
          </form>

          <div className="mt-5 pt-4 border-t border-slate-100 text-center">
            {isUserPage ? (
              <Link to="/login" className="text-xs font-medium text-[#008080] hover:underline">
                Super Admin? Go to Admin Login →
              </Link>
            ) : (
              <Link to="/user-login" className="text-xs font-medium text-[#008080] hover:underline">
                Employee? Go to User Login →
              </Link>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

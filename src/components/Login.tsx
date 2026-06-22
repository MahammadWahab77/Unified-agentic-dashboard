import { useState } from 'react';
import { fetchApi, setToken, setUser } from '../lib/api';

export default function Login({ onLogin }: { onLogin: () => void }) {
  const [loginId, setLoginId] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const data = await fetchApi('/auth/staging-login', {
        method: 'POST',
        body: JSON.stringify({ loginId })
      });
      setToken(data.token);
      setUser(data.user);
      onLogin();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8 font-sans">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="flex justify-center mb-4">
          <div className="w-14 h-14 bg-indigo-600 rounded-xl flex items-center justify-center text-white font-bold text-3xl shadow-sm">P</div>
        </div>
        <h2 className="mt-2 text-center text-2xl font-bold tracking-tight text-slate-900">
          PRE Onboarding AI
        </h2>
        <p className="mt-2 text-center text-sm font-medium text-emerald-600 uppercase tracking-wider">
          Staging Environment
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-4 shadow-sm border border-slate-200 sm:rounded-xl sm:px-10">
          <form className="space-y-6" onSubmit={handleSubmit}>
            <div>
              <label htmlFor="loginId" className="block text-sm font-semibold text-slate-700">
                Registered Mobile Number or Email ID
              </label>
              <div className="mt-1">
                <input
                  id="loginId"
                  name="loginId"
                  type="text"
                  required
                  value={loginId}
                  onChange={(e) => setLoginId(e.target.value)}
                  className="block w-full appearance-none rounded-md border border-slate-300 px-3 py-2 text-slate-800 placeholder-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 sm:text-sm"
                  placeholder="e.g. 9999999999 or user@example.com"
                />
              </div>
            </div>

            {error && (
              <div className="text-red-700 text-sm bg-red-50 border border-red-100 p-3 rounded-md font-medium">
                {error}
              </div>
            )}

            <div>
              <button
                type="submit"
                disabled={loading}
                className="flex w-full justify-center rounded-md border border-transparent bg-indigo-600 py-2.5 px-4 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:opacity-50"
              >
                {loading ? 'Authenticating...' : 'View Dashboard'}
              </button>
            </div>
          </form>
          
          <div className="mt-6 text-xs text-slate-500 text-center font-medium">
            Note: OTP is disabled in staging. Use a registered system profile number or email. <br/>(Try 9999999999 / john@example.com)
          </div>
        </div>
      </div>
    </div>
  );
}

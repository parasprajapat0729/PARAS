import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import QRCode from 'qrcode';
import {
  Check,
  Copy,
  KeyRound,
  LogOut,
  Mail,
  RefreshCw,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { COMPANY_INFO } from '../data/siteData';
import { SeoHead } from './SeoHead';
import {
  buildOtpAuthUri,
  generateBase32Secret,
  verifyClientTotp,
} from '../utils/totpClient';

type TwoFaMethod = 'authenticator' | 'email';

export const SupplierTwoFactorGate: React.FC = () => {
  const { firebaseUser, signingOut, markTwoFactorVerified, signOut } = useAuth();
  const { lang, pick } = useLanguage();

  const [method, setMethod] = useState<TwoFaMethod>('authenticator');
  const [initializing, setInitializing] = useState(true);
  const [serverMode, setServerMode] = useState(true);
  const [totpEnrolled, setTotpEnrolled] = useState(false);
  const [emailOtpAvailable, setEmailOtpAvailable] = useState(false);

  const [setupSecret, setSetupSecret] = useState('');
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [copiedSecret, setCopiedSecret] = useState(false);

  const [code, setCode] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [sendingEmail, setSendingEmail] = useState(false);
  const [emailSent, setEmailSent] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = window.setInterval(() => {
      setResendCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [resendCooldown]);

  const generateQrImage = useCallback(async (otpauthUri: string) => {
    try {
      const url = await QRCode.toDataURL(otpauthUri, {
        width: 204,
        margin: 2,
        color: { dark: '#0f172a', light: '#ffffff' },
      });
      setQrDataUrl(url);
    } catch {
      setQrDataUrl('');
    }
  }, []);

  const requestTotpSetup = useCallback(
    async (reset = false) => {
      if (!firebaseUser) return;
      setError(null);
      setInfo(null);
      try {
        const idToken = await firebaseUser.getIdToken();
        const resp = await fetch('/api/auth/2fa/totp/setup', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${idToken}`,
          },
          body: JSON.stringify({ reset }),
        });

        const ct = resp.headers.get('content-type') || '';
        if (resp.ok && ct.includes('application/json')) {
          const data = (await resp.json()) as { secret: string; otpauthUri: string };
          setSetupSecret(data.secret);
          setTotpEnrolled(false);
          await generateQrImage(data.otpauthUri);
          return;
        }
      } catch {
        // Fallback below if static host
      }

      const fallbackSecret = generateBase32Secret(20);
      const uri = buildOtpAuthUri(firebaseUser.email || 'supplier', fallbackSecret);
      setServerMode(false);
      setSetupSecret(fallbackSecret);
      setTotpEnrolled(false);
      await generateQrImage(uri);
    },
    [firebaseUser, generateQrImage]
  );

  useEffect(() => {
    let active = true;

    async function loadStatus() {
      if (!firebaseUser) return;
      setInitializing(true);
      setError(null);
      try {
        const idToken = await firebaseUser.getIdToken();
        const resp = await fetch('/api/auth/2fa/status', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${idToken}`,
          },
          body: JSON.stringify({}),
        });

        const ct = resp.headers.get('content-type') || '';
        if (resp.ok && ct.includes('application/json')) {
          const data = (await resp.json()) as {
            totpEnrolled: boolean;
            emailOtpAvailable: boolean;
          };
          if (!active) return;
          setServerMode(true);
          setTotpEnrolled(Boolean(data.totpEnrolled));
          setEmailOtpAvailable(Boolean(data.emailOtpAvailable));
          if (!data.totpEnrolled) {
            await requestTotpSetup(false);
          }
          setInitializing(false);
          return;
        }
      } catch {
        // Static-only hosting fallback below
      }

      if (!active) return;
      setServerMode(false);
      setEmailOtpAvailable(false);
      await requestTotpSetup(false);
      setInitializing(false);
    }

    void loadStatus();
    return () => {
      active = false;
    };
  }, [firebaseUser, requestTotpSetup]);

  const handleCopySecret = async () => {
    if (!setupSecret) return;
    try {
      await navigator.clipboard.writeText(setupSecret);
      setCopiedSecret(true);
      window.setTimeout(() => setCopiedSecret(false), 2000);
    } catch {
      // Clipboard blocked
    }
  };

  const handleSendEmailOtp = async () => {
    if (!firebaseUser || sendingEmail || resendCooldown > 0) return;
    setError(null);
    setInfo(null);
    setSendingEmail(true);
    try {
      const idToken = await firebaseUser.getIdToken();
      const resp = await fetch('/api/auth/2fa/email/send', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({}),
      });
      const ct = resp.headers.get('content-type') || '';
      const data = ct.includes('application/json')
        ? ((await resp.json()) as { sent?: boolean; error?: string; code?: string })
        : {};

      if (!resp.ok || !data.sent) {
        setError(
          data.error ||
            pick(
              'Email verification is not available right now. Please use the Authenticator App tab.',
              'ईमेल सत्यापन अभी उपलब्ध नहीं है। कृपया ऑथेंटिकेटर ऐप टैब का उपयोग करें।'
            )
        );
        return;
      }

      setEmailSent(true);
      setResendCooldown(35);
      setInfo(
        pick(
          `A 6-digit verification code has been sent to ${firebaseUser.email}. It expires in 5 minutes.`,
          `${firebaseUser.email} पर 6-अंकों का सत्यापन कोड भेजा गया है। यह 5 मिनट में समाप्त हो जाएगा।`
        )
      );
    } catch {
      setError(
        pick(
          'Unable to send email code right now. Please use the Authenticator App tab.',
          'अभी ईमेल कोड नहीं भेजा जा सका। कृपया ऑथेंटिकेटर ऐप टैब का उपयोग करें।'
        )
      );
    } finally {
      setSendingEmail(false);
    }
  };

  const handleVerifySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || verifying) return;
    const cleaned = code.replace(/\s+/g, '');
    if (!/^\d{6}$/.test(cleaned)) {
      setError(
        pick(
          'Please enter a valid 6-digit numeric code.',
          'कृपया 6 अंकों का वैध सत्यापन कोड दर्ज करें।'
        )
      );
      return;
    }

    setError(null);
    setVerifying(true);

    try {
      if (method === 'authenticator') {
        if (serverMode) {
          const idToken = await firebaseUser.getIdToken();
          const resp = await fetch('/api/auth/2fa/totp/verify', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${idToken}`,
            },
            body: JSON.stringify({ code: cleaned }),
          });
          const ct = resp.headers.get('content-type') || '';
          const data = ct.includes('application/json')
            ? ((await resp.json()) as { verified?: boolean; token?: string; error?: string })
            : {};

          if (!resp.ok || !data.verified) {
            setError(
              data.error ||
                pick(
                  'Invalid 6-digit code. Please check your authenticator app and try again.',
                  'अमान्य 6-अंकों का कोड। कृपया अपने ऑथेंटिकेटर ऐप की जांच करें और पुनः प्रयास करें।'
                )
            );
            return;
          }
          markTwoFactorVerified(data.token || 'verified');
          return;
        }

        // Static-only resilience verification
        const valid = await verifyClientTotp(setupSecret, cleaned);
        if (!valid) {
          setError(
            pick(
              'Invalid 6-digit code. Ensure your device time is accurate and enter the latest code from your authenticator app.',
              'अमान्य 6-अंकों का कोड। कृपया अपने ऑथेंटिकेटर ऐप का नवीनतम कोड दर्ज करें।'
            )
          );
          return;
        }
        markTwoFactorVerified('totp-session');
        return;
      }

      // Email OTP verification
      const idToken = await firebaseUser.getIdToken();
      const resp = await fetch('/api/auth/2fa/email/verify', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({ code: cleaned }),
      });
      const ct = resp.headers.get('content-type') || '';
      const data = ct.includes('application/json')
        ? ((await resp.json()) as { verified?: boolean; token?: string; error?: string })
        : {};

      if (!resp.ok || !data.verified) {
        setError(
          data.error ||
            pick(
              'Invalid or expired email verification code. Please try again.',
              'अमान्य या समाप्त ईमेल सत्यापन कोड। कृपया पुनः प्रयास करें।'
            )
        );
        return;
      }
      markTwoFactorVerified(data.token || 'verified');
    } catch {
      setError(
        pick(
          'Could not verify your code right now. Please try again.',
          'अभी कोड सत्यापित नहीं हो सका। कृपया पुनः प्रयास करें।'
        )
      );
    } finally {
      setVerifying(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <SeoHead
        title="Two-Factor Verification — AVITAAS Supplier Portal"
        description="Complete two-factor authentication to access the AVITAAS Supplier Portal."
      />

      <header className="bg-white border-b border-slate-200 px-6 h-16 flex items-center justify-between gap-4">
        <Link to={`/${lang}`} className="inline-flex items-center">
          <img
            src={COMPANY_INFO.logo}
            alt="AVITAAS Recycling Hub"
            className="h-11 w-auto object-contain mix-blend-multiply"
          />
        </Link>
        <button
          type="button"
          disabled={signingOut}
          onClick={() => void signOut()}
          className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-slate-700 border border-slate-300 hover:bg-slate-100 disabled:opacity-60 rounded-lg transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>{signingOut ? pick('Signing Out...', 'साइन आउट हो रहा है...') : pick('Sign Out', 'साइन आउट')}</span>
        </button>
      </header>

      <div className="flex-1 flex items-center justify-center p-4 sm:p-6">
        <div className="max-w-lg w-full bg-white border border-slate-200 rounded-2xl shadow-sm p-6 sm:p-8">
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-800">
            <ShieldCheck className="w-4 h-4" />
            <span>{pick('Step 2 of 2 · Two-Factor Authentication', 'चरण 2 / 2 · दो-चरणीय प्रमाणीकरण (2FA)')}</span>
          </div>

          <h1 className="mt-2 text-2xl font-extrabold text-slate-900">
            {pick('Verify Your Supplier Login', 'अपना सप्लायर लॉगिन सत्यापित करें')}
          </h1>

          <p className="mt-2 text-sm text-slate-600 leading-relaxed">
            {pick(
              'Signed in as ',
              'लॉग इन खाता: '
            )}
            <span className="font-mono font-semibold text-slate-900">{firebaseUser?.email}</span>
            {pick(
              '. Enter a 6-digit verification code to unlock the Supplier Portal. Two-factor verification is required after every logout.',
              '। सप्लायर पोर्टल खोलने के लिए 6-अंकों का सत्यापन कोड दर्ज करें। हर लॉगआउट के बाद दो-चरणीय सत्यापन अनिवार्य है।'
            )}
          </p>

          {/* Method Switcher */}
          <div className="mt-5 grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => {
                setMethod('authenticator');
                setCode('');
                setError(null);
                setInfo(null);
              }}
              className={`inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold rounded-md transition-colors ${
                method === 'authenticator'
                  ? 'bg-white text-emerald-950 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span>{pick('Authenticator App', 'ऑथेंटिकेटर ऐप')}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMethod('email');
                setCode('');
                setError(null);
                setInfo(null);
              }}
              className={`inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold rounded-md transition-colors ${
                method === 'email'
                  ? 'bg-white text-emerald-950 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Mail className="w-3.5 h-3.5" />
              <span>{pick('Email Code (OTP)', 'ईमेल कोड (OTP)')}</span>
            </button>
          </div>

          {initializing ? (
            <div className="py-12 text-center text-sm text-slate-500">
              {pick('Preparing two-factor verification...', 'दो-चरणीय सत्यापन तैयार हो रहा है...')}
            </div>
          ) : (
            <div className="mt-6 space-y-5">
              {/* Authenticator App Flow */}
              {method === 'authenticator' && (
                <>
                  {!totpEnrolled && (
                    <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-4">
                      <p className="text-xs text-slate-700 leading-relaxed">
                        {pick(
                          'Scan this QR code with Google Authenticator, Microsoft Authenticator, or Authy, then enter the 6-digit code shown in your app:',
                          'इस QR कोड को Google Authenticator, Microsoft Authenticator या Authy से स्कैन करें, और ऐप में दिखने वाला 6-अंकों का कोड नीचे दर्ज करें:'
                        )}
                      </p>

                      {qrDataUrl && (
                        <div className="flex justify-center">
                          <div className="p-2.5 bg-white border border-slate-200 rounded-xl">
                            <img
                              src={qrDataUrl}
                              alt="AVITAAS Supplier Portal 2FA QR Code"
                              className="w-44 h-44 object-contain"
                            />
                          </div>
                        </div>
                      )}

                      {setupSecret && (
                        <div className="space-y-1">
                          <p className="text-[11px] font-medium text-slate-500">
                            {pick('Or enter this setup key manually:', 'या यह सेटअप कुंजी मैन्युअल रूप से दर्ज करें:')}
                          </p>
                          <div className="flex items-center gap-2">
                            <code className="flex-1 px-3 py-2 text-xs font-mono bg-white border border-slate-200 rounded-lg text-slate-800 break-all select-all">
                              {setupSecret}
                            </code>
                            <button
                              type="button"
                              onClick={() => void handleCopySecret()}
                              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg shrink-0"
                            >
                              {copiedSecret ? (
                                <>
                                  <Check className="w-3.5 h-3.5 text-emerald-700" />
                                  <span>{pick('Copied', 'कॉपी हुआ')}</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3.5 h-3.5" />
                                  <span>{pick('Copy', 'कॉपी')}</span>
                                </>
                              )}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {totpEnrolled && (
                    <div className="p-4 bg-emerald-50/70 border border-emerald-200 rounded-xl flex items-start justify-between gap-3">
                      <p className="text-xs text-emerald-950 leading-relaxed">
                        {pick(
                          'Open your authenticator app (Google Authenticator / Microsoft Authenticator) and enter the current 6-digit code for AVITAAS Supplier Portal.',
                          'अपना ऑथेंटिकेटर ऐप खोलें और AVITAAS Supplier Portal के लिए वर्तमान 6-अंकों का कोड दर्ज करें।'
                        )}
                      </p>
                      <button
                        type="button"
                        onClick={() => void requestTotpSetup(true)}
                        title={pick('Reset Authenticator QR Code', 'QR कोड रीसेट करें')}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-900 hover:underline whitespace-nowrap shrink-0"
                      >
                        <RefreshCw className="w-3 h-3" />
                        <span>{pick('Reset QR', 'QR रीसेट')}</span>
                      </button>
                    </div>
                  )}
                </>
              )}

              {/* Email OTP Flow */}
              {method === 'email' && (
                <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
                  <p className="text-xs text-slate-700 leading-relaxed">
                    {pick(
                      `Receive a single-use 6-digit verification code at ${firebaseUser?.email}.`,
                      `${firebaseUser?.email} पर एकल-उपयोग 6-अंकों का सत्यापन कोड प्राप्त करें।`
                    )}
                  </p>
                  <button
                    type="button"
                    disabled={sendingEmail || resendCooldown > 0}
                    onClick={() => void handleSendEmailOtp()}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-emerald-950 bg-white border border-emerald-800/30 hover:bg-emerald-50 disabled:opacity-60 rounded-lg transition-colors"
                  >
                    <Mail className="w-3.5 h-3.5" />
                    <span>
                      {sendingEmail
                        ? pick('Sending code...', 'कोड भेजा जा रहा है...')
                        : resendCooldown > 0
                        ? pick(`Resend code in ${resendCooldown}s`, `${resendCooldown} सेकंड में पुनः भेजें`)
                        : emailSent
                        ? pick('Resend 6-Digit Email Code', '6-अंकों का ईमेल कोड पुनः भेजें')
                        : pick('Send 6-Digit Email Code', '6-अंकों का ईमेल कोड भेजें')}
                    </span>
                  </button>
                  {!emailOtpAvailable && (
                    <p className="text-[11px] text-slate-500">
                      {pick(
                        'Note: Email OTP requires SMTP credentials configured on the server. For immediate login without email setup, use the Authenticator App tab.',
                        'नोट: ईमेल OTP के लिए सर्वर पर SMTP सेटअप आवश्यक है। तुरंत लॉगिन के लिए ऑथेंटिकेटर ऐप टैब का उपयोग करें।'
                      )}
                    </p>
                  )}
                </div>
              )}

              {info && (
                <div className="p-3 text-xs text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-lg">
                  {info}
                </div>
              )}

              {error && (
                <div
                  role="alert"
                  className="p-3 text-xs text-red-800 bg-red-50 border border-red-200 rounded-lg"
                >
                  {error}
                </div>
              )}

              {/* 6-Digit Verification Input Form */}
              <form onSubmit={handleVerifySubmit} className="space-y-4">
                <div>
                  <label
                    htmlFor="supplier-2fa-code"
                    className="block text-xs font-semibold text-slate-700 mb-1.5"
                  >
                    {pick('Enter 6-Digit Verification Code', '6-अंकों का सत्यापन कोड दर्ज करें')}
                  </label>
                  <div className="relative">
                    <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="supplier-2fa-code"
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      pattern="[0-9]*"
                      maxLength={6}
                      required
                      autoFocus
                      value={code}
                      onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      placeholder="000000"
                      className="w-full pl-10 pr-4 py-3 text-center text-xl font-mono font-bold tracking-[0.45em] bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-800"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={verifying || code.length !== 6}
                  className="w-full flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold text-white bg-emerald-900 hover:bg-emerald-800 disabled:opacity-50 rounded-lg transition-colors"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>
                    {verifying
                      ? pick('Verifying...', 'सत्यापन हो रहा है...')
                      : pick('Verify & Enter Supplier Portal', 'सत्यापित करें और पोर्टल खोलें')}
                  </span>
                </button>
              </form>
            </div>
          )}

          <div className="mt-6 pt-5 border-t border-slate-200 flex items-center justify-between gap-3 text-xs text-slate-500">
            <span>{pick('Protected by session-bound 2FA', 'सत्र-आधारित 2FA द्वारा सुरक्षित')}</span>
            <button
              type="button"
              disabled={signingOut}
              onClick={() => void signOut()}
              className="font-semibold text-slate-700 hover:text-red-700 transition-colors"
            >
              {pick('Switch Account / Sign Out', 'खाता बदलें / साइन आउट')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

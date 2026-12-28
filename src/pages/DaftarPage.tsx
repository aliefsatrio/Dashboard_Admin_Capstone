import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { User, Lock, Mail, Shield, ArrowLeft, CheckCircle, MessageCircle, Clock } from 'lucide-react'

type Step = 'form' | 'otp' | 'success'

export default function DaftarPage() {
  const navigate = useNavigate()
  const [fullname, setFullname] = useState('')
  const [nip, setNip] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [step, setStep] = useState<Step>('form')

  // OTP state
  const [otp, setOtp] = useState<string[]>(['4', '8', '2', '', '', ''])
  const [isWhatsApp, setIsWhatsApp] = useState(false)
  const [seconds, setSeconds] = useState(44)
  const otpRefs = useRef<(HTMLInputElement | null)[]>([])
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  useEffect(() => {
    if (step === 'otp') {
      setSeconds(44)
      timerRef.current = setInterval(() => {
        setSeconds(prev => {
          if (prev <= 1) {
            clearInterval(timerRef.current!)
            return 0
          }
          return prev - 1
        })
      }, 1000)
      return () => {
        if (timerRef.current) clearInterval(timerRef.current)
      }
    }
  }, [step])

  const timerText = `0${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (fullname && email && password) {
      setStep('otp')
    }
  }

  const handleOtpChange = (index: number, value: string) => {
    if (!/^\d*$/.test(value)) return
    const newOtp = [...otp]
    newOtp[index] = value.slice(-1)
    setOtp(newOtp)
    if (value && index < 5) otpRefs.current[index + 1]?.focus()
  }

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      otpRefs.current[index - 1]?.focus()
    }
  }

  const handleVerify = () => {
    setStep('success')
  }

  return (
    <div
      className="min-h-screen flex items-center justify-center relative overflow-hidden py-10"
      style={{ backgroundColor: '#F2F3FF', minHeight: '930px' }}
    >
      {/* Glow effect */}
      <div
        className="absolute rounded-full pointer-events-none"
        style={{
          width: '600px',
          height: '600px',
          background: 'radial-gradient(ellipse, rgba(100,120,255,0.18) 0%, rgba(180,100,200,0.08) 50%, transparent 70%)',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          zIndex: 0,
        }}
      />

      {/* Card */}
      <div
        className="relative bg-white rounded-xl overflow-hidden"
        style={{
          width: '460px',
          minHeight: '620px',
          boxShadow: '0 4px 32px rgba(80,80,160,0.12)',
          zIndex: 1,
        }}
      >
        {/* Accent bar top */}
        <div
          style={{
            height: '4px',
            background: 'linear-gradient(90deg, #BA0022 0%, #7B2FBE 50%, #0051D5 100%)',
          }}
        />

        <div className="px-8 pb-8 pt-7 flex flex-col" style={{ paddingLeft: '32px', paddingRight: '32px' }}>
          {/* Logo area */}
          <div className="flex flex-col items-center mb-4">
            <div
              className="flex items-center justify-center rounded-full mb-2"
              style={{ width: '56px', height: '56px', backgroundColor: '#BA0022' }}
            >
              <svg width="34" height="34" viewBox="0 0 34 34" fill="none">
                <path d="M17 3L29 10V24L17 31L5 24V10L17 3Z" fill="white" fillOpacity="0.3" />
                <path d="M17 7L25.5 12V22L17 27L8.5 22V12L17 7Z" fill="white" fillOpacity="0.5" />
                <path d="M12 17H22M17 12V22" stroke="white" strokeWidth="2.5" strokeLinecap="round" />
                <circle cx="17" cy="17" r="3.5" fill="white" />
              </svg>
            </div>

            <div className="flex gap-1 mb-2">
              <div
                className="w-2 h-2 rounded-full"
                style={{ backgroundColor: step === 'form' ? '#BA0022' : '#C7CEFF' }}
              />
              <div
                className="w-2 h-2 rounded-full"
                style={{ backgroundColor: step === 'otp' ? '#BA0022' : '#C7CEFF' }}
              />
              <div
                className="w-2 h-2 rounded-full"
                style={{ backgroundColor: step === 'success' ? '#BA0022' : '#C7CEFF' }}
              />
            </div>

            <h1
              className="font-bold text-center tracking-wide"
              style={{ fontSize: '22px', lineHeight: '28px', color: '#131B2E' }}
            >
              {step === 'otp'
                ? 'Verifikasi OTP Operator'
                : step === 'success'
                ? 'Pendaftaran Berhasil'
                : 'Registrasi Operator Baru'}
            </h1>
            <p className="text-center mt-1 text-xs text-slate-500">
              {step === 'otp'
                ? 'Langkah 2 dari 3: Masukkan 6 digit kode keamanan dinas'
                : step === 'success'
                ? 'Akun operator telah diverifikasi'
                : 'Pendaftaran akun petugas berwenang sistem tanggap darurat SIGAP.'}
            </p>
          </div>

          <div className="w-full h-px mb-4" style={{ backgroundColor: '#EEF0FF' }} />

          {step === 'success' ? (
            <div className="text-center py-6">
              <div className="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-3">
                <CheckCircle size={26} />
              </div>
              <h2 className="font-bold text-slate-900 text-base mb-1">Pendaftaran Terkirim &amp; Terverifikasi!</h2>
              <p className="text-xs text-slate-500 mb-6 leading-relaxed">
                Akun operator <strong>{fullname}</strong> ({email}) telah berhasil diverifikasi via OTP dan sedang menunggu otorisasi dari Duty Commander Pusat.
              </p>
              <button
                type="button"
                onClick={() => navigate('/login')}
                className="w-full font-semibold rounded-lg flex items-center justify-center gap-2 cursor-pointer"
                style={{
                  backgroundColor: '#BA0022',
                  color: '#FFFFFF',
                  height: '44px',
                  fontSize: '14px',
                }}
              >
                <ArrowLeft size={16} />
                Kembali ke Login
              </button>
            </div>
          ) : step === 'otp' ? (
            <div className="flex flex-col gap-4">
              <div className="text-center text-xs text-slate-600 leading-relaxed">
                {isWhatsApp
                  ? 'Kode 6 digit telah dikirimkan via WhatsApp ke nomor petugas terdaftar'
                  : `Kode 6 digit telah dikirimkan ke email resmi dinas: ${email || 'petugas@sigap.go.id'}`}
              </div>

              {/* 6 Digit OTP input */}
              <div className="flex justify-between gap-2 my-2">
                {otp.map((digit, idx) => (
                  <input
                    key={idx}
                    ref={el => {
                      otpRefs.current[idx] = el
                    }}
                    type="text"
                    maxLength={1}
                    value={digit}
                    onChange={e => handleOtpChange(idx, e.target.value)}
                    onKeyDown={e => handleOtpKeyDown(idx, e)}
                    className="w-11 h-12 text-center text-lg font-bold rounded-lg border outline-none transition-all"
                    style={{
                      borderColor: digit ? '#BA0022' : '#C7CEFF',
                      backgroundColor: digit ? '#FFF5F5' : '#FFFFFF',
                      color: '#131B2E',
                    }}
                  />
                ))}
              </div>

              {/* Countdown timer */}
              <div className="flex items-center justify-center gap-1.5 text-xs text-slate-500">
                <Clock size={13} />
                <span>Kirim ulang kode dalam {timerText}</span>
              </div>

              {/* Toggle Email / WhatsApp */}
              <div className="flex items-center justify-center gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => setIsWhatsApp(false)}
                  className="flex items-center gap-1 font-medium transition-colors cursor-pointer"
                  style={{ color: !isWhatsApp ? '#BA0022' : '#64748B', fontWeight: !isWhatsApp ? 700 : 400 }}
                >
                  <Mail size={13} />
                  <span>Kirim via Email</span>
                </button>
                <span className="text-slate-300">•</span>
                <button
                  type="button"
                  onClick={() => setIsWhatsApp(true)}
                  className="flex items-center gap-1 font-medium transition-colors cursor-pointer"
                  style={{ color: isWhatsApp ? '#059669' : '#64748B', fontWeight: isWhatsApp ? 700 : 400 }}
                >
                  <MessageCircle size={13} />
                  <span>Kirim via WhatsApp</span>
                </button>
              </div>

              {/* Submit OTP */}
              <button
                type="button"
                onClick={handleVerify}
                className="w-full font-semibold rounded-lg flex items-center justify-center mt-2 transition-opacity hover:opacity-90 cursor-pointer"
                style={{
                  backgroundColor: '#BA0022',
                  color: '#FFFFFF',
                  height: '44px',
                  fontSize: '15px',
                  border: 'none',
                }}
              >
                Verifikasi &amp; Lanjutkan →
              </button>

              <button
                type="button"
                onClick={() => setStep('form')}
                className="text-center text-xs text-slate-500 hover:text-slate-800 transition-colors cursor-pointer"
              >
                ← Ubah Data Registrasi
              </button>

              {/* Security info box matching mobile */}
              <div
                className="p-3 rounded-lg text-xs leading-relaxed mt-1"
                style={{ backgroundColor: '#F0F4FF', color: '#1E3A8A', border: '1px solid #DBEAFE' }}
              >
                <div className="font-bold flex items-center gap-1.5 mb-1 text-blue-900">
                  <Shield size={13} />
                  Jaminan Otorisasi &amp; Validitas Dinas
                </div>
                Verifikasi multi-faktor (MFA) ini mengacu pada standar keamanan sistem darurat SIGAP untuk mencegah akses ilegal ke jaringan komando Pusdalops.
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="flex flex-col gap-3">
              <div>
                <label className="block font-semibold mb-1 text-xs text-slate-800">
                  Nama Lengkap Petugas *
                </label>
                <div
                  className="flex items-center rounded-lg px-3 gap-2"
                  style={{ backgroundColor: '#EAEDFF', height: '38px', border: '1px solid #C7CEFF' }}
                >
                  <User size={15} style={{ color: '#5C3F3E', flexShrink: 0 }} />
                  <input
                    type="text"
                    required
                    value={fullname}
                    onChange={e => setFullname(e.target.value)}
                    placeholder="Contoh: Budi Santoso"
                    className="flex-1 bg-transparent outline-none text-xs text-slate-900"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold mb-1 text-xs text-slate-800">
                  NIP / ID Personil Pusdalops
                </label>
                <div
                  className="flex items-center rounded-lg px-3 gap-2"
                  style={{ backgroundColor: '#EAEDFF', height: '38px', border: '1px solid #C7CEFF' }}
                >
                  <Shield size={15} style={{ color: '#5C3F3E', flexShrink: 0 }} />
                  <input
                    type="text"
                    value={nip}
                    onChange={e => setNip(e.target.value)}
                    placeholder="19850324 201001 1 008"
                    className="flex-1 bg-transparent outline-none text-xs font-mono text-slate-900"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold mb-1 text-xs text-slate-800">
                  Email Dinas Resmi *
                </label>
                <div
                  className="flex items-center rounded-lg px-3 gap-2"
                  style={{ backgroundColor: '#EAEDFF', height: '38px', border: '1px solid #C7CEFF' }}
                >
                  <Mail size={15} style={{ color: '#5C3F3E', flexShrink: 0 }} />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    placeholder="nama@pusdalops.sigap.go.id"
                    className="flex-1 bg-transparent outline-none text-xs text-slate-900"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold mb-1 text-xs text-slate-800">
                  Kata Sandi *
                </label>
                <div
                  className="flex items-center rounded-lg px-3 gap-2"
                  style={{ backgroundColor: '#EAEDFF', height: '38px', border: '1px solid #C7CEFF' }}
                >
                  <Lock size={15} style={{ color: '#5C3F3E', flexShrink: 0 }} />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    placeholder="Minimal 8 karakter kombinasi"
                    className="flex-1 bg-transparent outline-none text-xs text-slate-900"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full font-semibold rounded-lg flex items-center justify-center mt-3 transition-opacity hover:opacity-90"
                style={{
                  backgroundColor: '#BA0022',
                  color: '#FFFFFF',
                  height: '44px',
                  fontSize: '15px',
                  border: 'none',
                  cursor: 'pointer',
                }}
              >
                Lanjutkan ke Verifikasi OTP →
              </button>

              <div className="flex items-center justify-center gap-1 text-xs text-slate-500 mt-2">
                <span>Sudah memiliki akun resmi?</span>
                <button
                  type="button"
                  onClick={() => navigate('/login')}
                  className="text-blue-600 font-semibold hover:underline cursor-pointer"
                >
                  Masuk di sini
                </button>
              </div>
            </form>
          )}

          <div
            className="text-center mt-6"
            style={{ fontSize: '10px', lineHeight: '14px', color: '#916F6D' }}
          >
            SIGAP Integrated Emergency Management System • v3.2.0-PROD
          </div>
        </div>
      </div>
    </div>
  )
}

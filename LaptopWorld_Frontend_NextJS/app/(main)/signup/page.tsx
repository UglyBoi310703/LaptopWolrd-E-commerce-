"use client";

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { authService } from '@/services/authService';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { AlertCircle, CheckCircle2, Eye, EyeOff } from 'lucide-react';
import Header from '@/components/customer/Header';

export default function SignUpPage() {
  const router = useRouter();
  const { signUp, loading, error, clearError, user } = useAuth();

  const [formData, setFormData] = useState({
    full_name: '',
    email: '',
    password: '',
    confirm_password: '',
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [signUpSuccess, setSignUpSuccess] = useState(false);
  const [pendingEmail, setPendingEmail] = useState('');

  const [passwordStrength, setPasswordStrength] = useState<{
    score: number;
    label: string;
    color: string;
  }>({ score: 0, label: '', color: '' });

  // Redirect nếu đã đăng nhập
  useEffect(() => {
    if (user) {
      if (user.role === 'ADMIN') {
        router.replace('/admin');
      } else {
        router.replace('/');
      }
    }
  }, [user, router]);

  if (user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-muted-foreground">Đang chuyển hướng...</p>
      </div>
    );
  }

  // Kiểm tra độ mạnh mật khẩu
  const checkPasswordStrength = (password: string) => {
    let score = 0;
    const checks = [
      { test: password.length >= 8, points: 1 },
      { test: /[a-z]/.test(password), points: 1 },
      { test: /[A-Z]/.test(password), points: 1 },
      { test: /[0-9]/.test(password), points: 1 },
      { test: /[^A-Za-z0-9]/.test(password), points: 1 },
    ];

    checks.forEach(item => {
      if (item.test) score += item.points;
    });

    const labels = ['', 'Rất yếu', 'Yếu', 'Trung bình', 'Mạnh', 'Rất mạnh'];
    const colors = ['', 'bg-red-500', 'bg-orange-500', 'bg-yellow-500', 'bg-lime-500', 'bg-green-500'];

    return {
      score,
      label: labels[score] || 'Rất mạnh',
      color: colors[score] || 'bg-green-500',
    };
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));

    if (name === 'password') {
      setPasswordStrength(checkPasswordStrength(value));
    }

    // Xóa lỗi khi người dùng bắt đầu sửa
    if (localError) setLocalError(null);
    if (error) clearError();
  };

  const validateForm = () => {
    const { full_name, email, password, confirm_password } = formData;

    if (!full_name.trim()) return 'Vui lòng nhập họ và tên';
    if (!email.trim()) return 'Vui lòng nhập email';

    const emailRegex = /^[^\s@]+@[^s@]+.[^s@]+$/;
    if (!emailRegex.test(email)) return 'Email không hợp lệ';

    if (!password) return 'Vui lòng nhập mật khẩu';
    if (password.length < 8) return 'Mật khẩu phải có ít nhất 8 ký tự';

    if (password !== confirm_password) return 'Mật khẩu nhập lại không khớp';

    return null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    setSignUpSuccess(false);

    const validationError = validateForm();
    if (validationError) {
      setLocalError(validationError);
      return;
    }

    try {
      const result = await signUp({
        full_name: formData.full_name.trim(),
        email: formData.email.trim().toLowerCase(),
        password: formData.password,
        confirmPassword: formData.confirm_password,
      });

      if (result.success) {
        if (result.requiresVerification || !user.is_email_verified) {
          setSignUpSuccess(true);
          setPendingEmail(formData.email.trim());
          setFormData({ full_name: '', email: '', password: '', confirm_password: '' });
          return;
        }

        // Đăng nhập ngay nếu không cần xác thực email
        setTimeout(() => router.replace('/'), 500);
      } else {
        setLocalError(result.message || 'Đăng ký thất bại, vui lòng thử lại');
      }
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Có lỗi xảy ra khi đăng ký');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 via-white to-indigo-100 px-4 py-12">
      <Header />

      <div className="w-full max-w-md mt-16">
        <div className="bg-white rounded-2xl shadow-2xl p-8 border border-gray-100">
          {/* Header */}
          <div className="text-center mb-8">
            <h1 className="text-4xl font-bold text-gray-900 mb-2">LaptopWorld</h1>
            <p className="text-gray-600 text-lg">Tạo tài khoản miễn phí</p>
          </div>

          {/* Thông báo quan trọng */}
          <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-xl text-sm text-blue-800">
            <strong>Lưu ý:</strong> Sau khi đăng ký, bạn cần <strong>xác minh email</strong> trong vòng 24h để kích hoạt tài khoản.
          </div>

          {/* Thông báo thành công */}
          {signUpSuccess && (
            <div className="mb-6 p-5 bg-green-50 border border-green-200 rounded-xl text-green-800">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-6 h-6 text-green-600 flex-shrink-0" />
                <div>
                  <p className="font-semibold text-lg">Đăng ký thành công!</p>
                  <p className="mt-1">
                    Chúng tôi đã gửi email xác minh đến <strong>{pendingEmail}</strong>
                  </p>
                  <p className="text-xs mt-2 text-green-700">
                    Link xác minh có hiệu lực trong 24 giờ.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Lỗi */}
          {(error || localError) && !signUpSuccess && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl flex gap-3">
              <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
              <p className="text-sm text-red-700">{error || localError}</p>
            </div>
          )}

          {/* Form */}
          {!signUpSuccess && (
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Họ tên */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Họ và tên <span className="text-red-500">*</span>
                </label>
                <Input
                  name="full_name"
                  type="text"
                  placeholder="Nguyễn Văn A"
                  value={formData.full_name}
                  onChange={handleChange}
                  disabled={loading}
                  className="h-12"
                  required
                />
              </div>

              {/* Email */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Email <span className="text-red-500">*</span>
                </label>
                <Input
                  name="email"
                  type="email"
                  placeholder="you@example.com"
                  value={formData.email}
                  onChange={handleChange}
                  disabled={loading}
                  className="h-12"
                  required
                />
              </div>

              {/* Mật khẩu */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Mật khẩu <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <Input
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="••••••••"
                    value={formData.password}
                    onChange={handleChange}
                    disabled={loading}
                    className="h-12 pr-12"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
                  >
                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>

                {/* Thanh độ mạnh mật khẩu */}
                {formData.password && (
                  <div className="mt-3">
                    <div className="flex gap-1.5 mb-2">
                      {[1, 2, 3, 4, 5].map((i) => (
                        <div
                          key={i}
                          className={`h-2 flex-1 rounded-full transition-all ${
                            i <= passwordStrength.score ? passwordStrength.color : 'bg-gray-200'
                          }`}
                        />
                      ))}
                    </div>
                    <p className={`text-xs font-medium ${passwordStrength.score >= 4 ? 'text-green-600' : passwordStrength.score >= 2 ? 'text-yellow-600' : 'text-red-600'}`}>
                      {passwordStrength.label}
                    </p>
                  </div>
                )}
              </div>

              {/* Nhập lại mật khẩu */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Nhập lại mật khẩu <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <Input
                    name="confirm_password"
                    type={showConfirmPassword ? 'text' : 'password'}
                    placeholder="••••••••"
                    value={formData.confirm_password}
                    onChange={handleChange}
                    disabled={loading}
                    className="h-12 pr-12"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
                  >
                    {showConfirmPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
              </div>

              <Button
                type="submit"
                disabled={loading || passwordStrength.score < 3}
                className="w-full h-12 text-lg bg-accent text-white font-medium rounded-lg hover:bg-accent/90 disabled:opacity-50 disabled:cursor-not-allowed transition"
              >
                {loading ? 'Đang tạo tài khoản...' : 'Đăng ký ngay'}
              </Button>
            </form>
          )}

          {/* Divider */}
          <div className="relative my-8">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-gray-300"></div>
            </div>
            <div className="relative flex justify-center text-sm">
              <span className="bg-white px-4 text-gray-500">Hoặc</span>
            </div>
          </div>

          {/* Đăng nhập */}
          <p className="text-center text-gray-600">
            Đã có tài khoản?{' '}
            <Link href="/login" className="font-semibold text-blue-600 hover:text-blue-700 hover:underline">
              Đăng nhập ngay
            </Link>
          </p>
        </div>

        {/* Footer nhỏ */}
        <p className="text-center text-xs text-gray-500 mt-8">
          Bằng việc đăng ký, bạn đồng ý với{' '}
          <a href="#" className="underline hover:text-gray-700">Điều khoản dịch vụ</a> và{' '}
          <a href="#" className="underline hover:text-gray-700">Chính sách bảo mật</a> của chúng tôi.
        </p>
      </div>
    </div>
  );
}
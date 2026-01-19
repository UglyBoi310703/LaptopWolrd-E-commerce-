"use client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Header from "@/components/customer/Header";
import { authService } from "@/services/authService";
import { Button } from "@/components/ui/button";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import Link from "next/link";

type Status = "pending" | "success" | "error";

function VerifyEmailContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const token = searchParams.get("token");

  const [status, setStatus] = useState<Status>("pending");
  const [message, setMessage] = useState<string>("Đang xác thực email...");

  useEffect(() => {
    const runVerify = async () => {
      if (!token) {
        setStatus("error");
        setMessage("Thiếu token xác thực. Vui lòng kiểm tra lại email hoặc yêu cầu gửi lại.");
        return;
      }

      try {
        setStatus("pending");
        setMessage("Đang xác thực email...");
        const res = await authService.verifyEmail(token);
        setStatus("success");
        setMessage((res as { message?: string })?.message || "Xác thực email thành công. Bạn có thể đăng nhập ngay.");
      } catch (err) {
        setStatus("error");
        setMessage(
          err instanceof Error
            ? err.message
            : "Xác thực thất bại hoặc link đã hết hạn. Vui lòng yêu cầu gửi lại email xác thực."
        );
      }
    };

    runVerify();
  }, [token]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 px-4 py-10">
      <Header />
      <div className="w-full max-w-md mt-10">
        <div className="bg-white rounded-lg shadow-xl p-8">
          <div className="text-center mb-6">
            <h1 className="text-2xl font-bold text-gray-900">Xác thực email</h1>
            <p className="text-gray-600 text-sm mt-1">Hoàn tất bước cuối để đăng nhập.</p>
          </div>

          <div
            className={`mb-6 rounded-lg border p-4 flex items-start gap-3 ${
              status === "success"
                ? "bg-green-50 border-green-200 text-green-800"
                : status === "error"
                ? "bg-red-50 border-red-200 text-red-700"
                : "bg-blue-50 border-blue-200 text-blue-800"
            }`}
          >
            {status === "pending" && <Loader2 className="h-5 w-5 animate-spin mt-0.5" />}
            {status === "success" && <CheckCircle2 className="h-5 w-5 mt-0.5 text-green-600" />}
            {status === "error" && <AlertCircle className="h-5 w-5 mt-0.5 text-red-600" />}
            <p className="text-sm">{message}</p>
          </div>

          <div className="grid gap-3">
            <Button onClick={() => router.replace("/login")} className="w-full">
              Đến trang đăng nhập
            </Button>
            <Button variant="outline" asChild className="w-full">
              <Link href="/">Về trang chủ</Link>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <VerifyEmailContent />
    </Suspense>
  );
}


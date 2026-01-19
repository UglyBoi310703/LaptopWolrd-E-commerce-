"use client";
import { useState, useEffect } from "react";
import { useRequireRole } from "@/hooks/useAuth";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { SettingsLayout } from "../SettingsLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Mail, Save, ChevronLeft, Loader2 } from "lucide-react";
import Link from "next/link";
import { settingsService, SmtpConfig } from "@/services/settingsService";
import { toast } from "sonner";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";

interface EmailData {
    senderName: string;
    senderEmail: string;
    smtpServer: string;
    smtpPort: number;
    useSSL: boolean;
    username: string;
}

export default function EmailSettingsPage() {
    const authorized = useRequireRole("ADMIN");
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [isTesting, setIsTesting] = useState(false);
    const [emailData, setEmailData] = useState<EmailData>({
        senderName: "",
        senderEmail: "",
        smtpServer: "",
        smtpPort: 587,
        useSSL: true,
        username: "",
    });
    const [password, setPassword] = useState("");
    const [hasPasswordChanged, setHasPasswordChanged] = useState(false);
    const [testEmail, setTestEmail] = useState("");
    const [encryption, setEncryption] = useState<'none' | 'starttls' | 'ssl'>('starttls');

    useEffect(() => {
        const fetchData = async () => {
            try {
                setIsLoading(true);
                const data = await settingsService.getSmtpConfig();
                
                setEmailData({
                    senderName: data.from_name || "",
                    senderEmail: data.from_email || "",
                    smtpServer: data.host || "",
                    smtpPort: data.port || 587,
                    useSSL: data.secure ?? true,
                    username: data.user || "",
                });
                if (data.port === 465) {
                    setEncryption('ssl');
                } else if (data.secure === false || data.port === 587) {
                    setEncryption('starttls');
                } else {
                    setEncryption('none');
                }
            } catch (err: any) {
                const msg = err.message || "Không thể tải cấu hình Email";
                toast.error(msg);
            } finally {
                setIsLoading(false);
            }
        };
        
        if (authorized) {
            fetchData();
        }
    }, [authorized]);

    if (!authorized) {
        return null;
    }

    const handleSave = async () => {
        try {
            setIsSaving(true);
            
            const payload: Partial<SmtpConfig> = {
                host: emailData.smtpServer,
                port: emailData.smtpPort,
                secure: encryption === 'ssl',        // chỉ true khi dùng cổng 465
                user: emailData.username,
                from_email: emailData.senderEmail,
                from_name: emailData.senderName,
            };
        
            if (hasPasswordChanged && password) {
                payload.password = password;
            }

            await settingsService.updateSmtpConfig(payload);
            
            toast.success("Đã lưu cài đặt Email thành công");
            setHasPasswordChanged(false);
            setPassword("");
        } catch (err: any) {
            const msg = err.message || "Không thể lưu cài đặt Email";
            toast.error(msg);
        } finally {
            setIsSaving(false);
        }
    };

    const handleTestConnection = async () => {
        if (!testEmail || !testEmail.includes("@")) {
          toast.error("Vui lòng nhập địa chỉ email hợp lệ để kiểm tra");
          return;
        }
      
        try {
          setIsTesting(true);
      
          const configToTest: Partial<SmtpConfig> = {
            host: emailData.smtpServer,
            port: emailData.smtpPort,
            secure: encryption === 'ssl',
            user: emailData.username,
            from_email: emailData.senderEmail,
            from_name: emailData.senderName,
          };
      
          // CHỈ gửi password nếu người dùng vừa nhập mới (muốn thay đổi)
          if (hasPasswordChanged && password.trim() !== "") {
            configToTest.password = password;
          }
          // Nếu không gửi password → backend sẽ tự dùng password đã lưu trong DB (an toàn!)
      
          await settingsService.testSmtpConfig({
            test_email: testEmail,
            smtp_config: configToTest,
          });
      
          toast.success("Email test đã được gửi thành công!");
        } catch (err: any) {
          toast.error(err.message || "Không thể gửi email test");
        } finally {
          setIsTesting(false);
        }
      };

    return (
        <AdminLayout>
            <div className="container mx-auto py-6 px-4">
                {/* Mobile back button */}
                <div className="lg:hidden mb-4">
                    <Link href="/admin/settings">
                        <Button variant="ghost" size="sm">
                            <ChevronLeft className="w-4 h-4 mr-2" />
                            Quay lại
                        </Button>
                    </Link>
                </div>

                <SettingsLayout>
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <Mail className="w-5 h-5" />
                                Cài đặt Email
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-6">
                            {isLoading && (
                                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                    <Loader2 className="w-4 h-4 animate-spin" />
                                    Đang tải dữ liệu...
                                </div>
                            )}
                            
                            {/* Sender Information */}
                            <div className="space-y-4">
                                <h3 className="text-lg font-semibold">Thông tin người gửi</h3>
                                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                        <label className="text-sm font-medium">
                                            Tên người gửi
                                        </label>
                                        <Input
                                            value={emailData.senderName}
                                            onChange={(e) =>
                                                setEmailData({
                                                    ...emailData,
                                                    senderName: e.target.value,
                                                })
                                            }
                                            placeholder="VD: ElectroShop"
                                            disabled={isLoading}
                                        />
                                        <p className="text-sm text-gray-500">
                                            Tên hiển thị khi gửi email cho khách hàng
                                        </p>
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-sm font-medium">
                                            Email người gửi
                                        </label>
                                        <Input
                                            type="email"
                                            value={emailData.senderEmail}
                                            onChange={(e) =>
                                                setEmailData({
                                                    ...emailData,
                                                    senderEmail: e.target.value,
                                                })
                                            }
                                            placeholder="VD: noreply@electroshop.vn"
                                            disabled={isLoading}
                                        />
                                        <p className="text-sm text-gray-500">
                                            Địa chỉ email gửi đi
                                        </p>
                                    </div>
                                </div>
                            </div>

                            <Separator />

                            {/* SMTP Configuration */}
                            <div className="space-y-4">
                                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                                    <p className="text-sm text-yellow-900 flex items-start gap-2">
                                        <span>⚠️</span>
                                        <span>
                                            Cài đặt SMTP nâng cao - Vui lòng cẩn thận khi thay đổi.
                                            Thông tin đăng nhập sẽ được mã hóa và bảo mật.
                                        </span>
                                    </p>
                                </div>

                                <h3 className="text-lg font-semibold">Cấu hình SMTP</h3>

                                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                        <label className="text-sm font-medium">Server SMTP</label>
                                        <Input
                                            value={emailData.smtpServer}
                                            onChange={(e) =>
                                                setEmailData({
                                                    ...emailData,
                                                    smtpServer: e.target.value,
                                                })
                                            }
                                            placeholder="VD: smtp.gmail.com"
                                            disabled={isLoading}
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-sm font-medium">Cổng SMTP</label>
                                        <Input
                                            type="number"
                                            value={emailData.smtpPort}
                                            onChange={(e) =>
                                                setEmailData({
                                                    ...emailData,
                                                    smtpPort: parseInt(e.target.value) || 587,
                                                })
                                            }
                                            placeholder="VD: 587"
                                            disabled={isLoading}
                                        />
                                        <p className="text-sm text-gray-500">
                                            Thông thường: 587 (TLS) hoặc 465 (SSL)
                                        </p>
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                        <label className="text-sm font-medium">
                                            Tên đăng nhập
                                        </label>
                                        <Input
                                            value={emailData.username}
                                            onChange={(e) =>
                                                setEmailData({
                                                    ...emailData,
                                                    username: e.target.value,
                                                })
                                            }
                                            placeholder="VD: your-email@gmail.com"
                                            disabled={isLoading}
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-sm font-medium">Mật khẩu</label>
                                        <Input
                                            type="password"
                                            value={password}
                                            onChange={(e) => {
                                                setPassword(e.target.value);
                                                setHasPasswordChanged(true);
                                            }}
                                            placeholder="••••••••••••"
                                            disabled={isLoading}
                                        />
                                        <p className="text-sm text-gray-500">
                                            Để trống nếu không muốn thay đổi
                                        </p>
                                    </div>
                                </div>
                                <div className="space-y-4">
    <label className="text-sm font-medium">Mã hóa kết nối</label>
    
    <RadioGroup 
        value={encryption} 
        onValueChange={(value: 'none' | 'starttls' | 'ssl') => {
            setEncryption(value);
            
            if (value === 'ssl') {
                setEmailData(prev => ({ ...prev, smtpPort: 465, useSSL: true }));
            } else if (value === 'starttls') {
                setEmailData(prev => ({ ...prev, smtpPort: 587, useSSL: false }));
            } else {
                setEmailData(prev => ({ ...prev, useSSL: false }));
            }
        }}
        disabled={isLoading}
    >
        <div className="flex items-center space-x-2">
            <RadioGroupItem value="starttls" id="starttls" />
            <Label htmlFor="starttls" className="cursor-pointer">
                <div>
                    <div className="font-medium">STARTTLS (khuyên dùng)</div>
                    <div className="text-xs text-muted-foreground">Cổng 587 – Gmail, Outlook, SendGrid, Mailgun...</div>
                </div>
            </Label>
        </div>

        <div className="flex items-center space-x-2 mt-3">
            <RadioGroupItem value="ssl" id="ssl" />
            <Label htmlFor="ssl" className="cursor-pointer">
                <div>
                    <div className="font-medium">SSL (cổng 465)</div>
                    <div className="text-xs text-muted-foreground">Kết nối SSL ngay từ đầu (ít dùng hơn)</div>
                </div>
            </Label>
        </div>

        <div className="flex items-center space-x-2 mt-3">
            <RadioGroupItem value="none" id="none" />
            <Label htmlFor="none" className="cursor-pointer">
                <div>
                    <div className="font-medium">Không mã hóa</div>
                    <div className="text-xs text-red-600">Không an toàn – chỉ dùng nội bộ</div>
                </div>
            </Label>
        </div>
    </RadioGroup>
</div>
                            </div>

                            <Separator />

                            {/* Email Templates Info */}
                            <div className="space-y-4">
                                <h3 className="text-lg font-semibold">Email tự động</h3>
                                <div className="space-y-2 text-sm text-gray-600">
                                    <p>Hệ thống sẽ tự động gửi email trong các trường hợp:</p>
                                    <ul className="list-disc list-inside space-y-1 ml-4">
                                        <li>Xác nhận đơn hàng mới</li>
                                        <li>Cập nhật trạng thái đơn hàng</li>
                                        <li>Thông báo giao hàng thành công</li>
                                        <li>Đặt lại mật khẩu</li>
                                        <li>Xác thực tài khoản</li>
                                    </ul>
                                </div>
                            </div>

                            <Separator />

                            {/* Test Connection */}
                            <div className="space-y-4">
                                <h3 className="text-lg font-semibold">Kiểm tra kết nối</h3>
                                <div className="space-y-2">
                                    <label className="text-sm font-medium">
                                        Email nhận thử nghiệm
                                    </label>
                                    <Input
                                        type="email"
                                        value={testEmail}
                                        onChange={(e) => setTestEmail(e.target.value)}
                                        placeholder="VD: test@example.com"
                                        disabled={isLoading || isTesting || isSaving}
                                    />
                                    <p className="text-sm text-gray-500">
                                        Nhập email để nhận email kiểm tra kết nối SMTP
                                    </p>
                                </div>
                                <Button
                                    onClick={handleTestConnection}
                                    variant="outline"
                                    className="w-full"
                                    disabled={isLoading || isTesting || isSaving || !testEmail}
                                >
                                    {isTesting ? (
                                        <>
                                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                            Đang kiểm tra...
                                        </>
                                    ) : (
                                        <>
                                            <Mail className="w-4 h-4 mr-2" />
                                            Kiểm tra kết nối
                                        </>
                                    )}
                                </Button>
                            </div>

                            <Separator />

                            {/* Actions */}
                            <div className="space-y-3">

                                <Button
                                    onClick={handleSave}
                                    className="w-full"
                                    disabled={isLoading || isSaving || isTesting}
                                >
                                    {isSaving ? (
                                        <>
                                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                            Đang lưu...
                                        </>
                                    ) : (
                                        <>
                                            <Save className="w-4 h-4 mr-2" />
                                            Lưu cài đặt Email
                                        </>
                                    )}
                                </Button>
                            </div>
                        </CardContent>
                    </Card>
                </SettingsLayout>
            </div>
        </AdminLayout>
    );
}
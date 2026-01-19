"use client";

import { useState } from "react";
import { Phone, MessageCircle, Facebook, X, Menu } from "lucide-react";
import { Button } from "@/components/ui/button";

interface ContactButtonsProps {
    phoneNumber?: string;
    zaloNumber?: string;
    facebookUrl?: string;
    variant?: "inline" | "floating";
}

const ContactButtons = ({
    phoneNumber = "0393999999",
    zaloNumber = "0393999999",
    facebookUrl = "https://facebook.com/electroshop",
    variant = "inline",
}: ContactButtonsProps) => {
    const [isOpen, setIsOpen] = useState(false);

    if (variant === "floating") {
        return (
            <div className="fixed bottom-24 md:bottom-8 right-4 z-40">
                {/* Contact Buttons - chỉ hiển thị khi isOpen = true */}
                <div
                    className={`flex flex-col gap-3 mb-3 transition-all duration-300 ${
                        isOpen
                            ? "opacity-100 translate-y-0"
                            : "opacity-0 translate-y-4 pointer-events-none"
                    }`}
                >
                    {/* Phone */}
                    <a
                        href={`tel:${phoneNumber}`}
                        className="flex items-center justify-center w-14 h-14 rounded-full bg-green-500 hover:bg-green-600 text-white shadow-lg transition-transform hover:scale-110 active:scale-95"
                        title="Gọi điện"
                    >
                        <Phone className="w-6 h-6" />
                    </a>

                    {/* Zalo */}
                    <a
                        href={`https://zalo.me/${zaloNumber}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center justify-center w-14 h-14 rounded-full bg-blue-500 hover:bg-blue-600 text-white shadow-lg transition-transform hover:scale-110 active:scale-95"
                        title="Liên hệ qua Zalo"
                    >
                        <MessageCircle className="w-6 h-6" />
                    </a>

                    {/* Facebook */}
                    <a
                        href={facebookUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center justify-center w-14 h-14 rounded-full bg-blue-700 hover:bg-blue-800 text-white shadow-lg transition-transform hover:scale-110 active:scale-95"
                        title="Theo dõi Facebook"
                    >
                        <Facebook className="w-6 h-6" />
                    </a>
                </div>

                {/* Main Toggle Button */}
                <button
                    onClick={() => setIsOpen(!isOpen)}
                    className={`flex items-center justify-center w-12 h-12 rounded-full shadow-lg transition-all hover:scale-110 active:scale-95 ${
                        isOpen
                            ? "bg-gray-700 hover:bg-gray-800 rotate-90"
                            : "bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700"
                    } text-white`}
                    title={isOpen ? "Đóng" : "Liên hệ"}
                >
                    {isOpen ? (
                        <X className="w-6 h-6" />
                    ) : (
                        <Menu className="w-6 h-6" />
                    )}
                </button>
            </div>
        );
    }

    return (
        <section className="py-12 bg-gradient-to-r from-gray-50 to-white border-t border-b border-gray-200">
            <div className="container mx-auto px-4">
                <div className="text-center mb-8">
                    <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-2">
                        Liên Hệ Với Chúng Tôi
                    </h2>
                    <p className="text-gray-600 text-lg">
                        Hãy kết nối với chúng tôi qua các kênh sau
                    </p>
                </div>

                <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
                    {/* Phone Button */}
                    <a href={`tel:${phoneNumber}`}>
                        <Button className="flex items-center gap-2 px-8 py-6 text-base font-semibold rounded-lg shadow-md hover:shadow-lg transition-all hover:scale-105 active:scale-95 bg-green-500 hover:bg-green-600 text-white">
                            <Phone className="w-5 h-5" />
                            Gọi Điện: {phoneNumber}
                        </Button>
                    </a>

                    {/* Zalo Button */}
                    <a
                        href={`https://zalo.me/${zaloNumber}`}
                        target="_blank"
                        rel="noopener noreferrer"
                    >
                        <Button className="flex items-center gap-2 px-8 py-6 text-base font-semibold rounded-lg shadow-md hover:shadow-lg transition-all hover:scale-105 active:scale-95 bg-blue-500 hover:bg-blue-600 text-white">
                            <MessageCircle className="w-5 h-5" />
                            Chat Zalo
                        </Button>
                    </a>

                    {/* Facebook Button */}
                    <a
                        href={facebookUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                    >
                        <Button className="flex items-center gap-2 px-8 py-6 text-base font-semibold rounded-lg shadow-md hover:shadow-lg transition-all hover:scale-105 active:scale-95 bg-blue-700 hover:bg-blue-800 text-white">
                            <Facebook className="w-5 h-5" />
                            Facebook
                        </Button>
                    </a>
                </div>
            </div>
        </section>
    );
};

export default ContactButtons;
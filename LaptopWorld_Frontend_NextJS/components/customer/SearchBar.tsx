"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Input } from "@/components/ui/input";
import { Search, X } from "lucide-react";

interface SearchBarProps {
    placeholder?: string;
    className?: string;
    isCompact?: boolean;
}

export default function SearchBar({
    placeholder = "Tìm kiếm sản phẩm...",
    className = "",
    isCompact = false,
}: SearchBarProps) {
    const router = useRouter();
    const [searchInput, setSearchInput] = useState("");

    const handleSearch = (query: string) => {
        if (query.trim()) {
            router.push(`/search?q=${encodeURIComponent(query)}`);
            setSearchInput("");
        }
    };

    const handleSearchKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === "Enter") {
            handleSearch((e.target as HTMLInputElement).value);
        }
    };

    const handleClear = () => {
        setSearchInput("");
    };

    if (isCompact) {
        return (
            <div className={`relative flex-1 ${className}`}>
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 md:w-5 md:h-5 text-muted-foreground" />
                <Input
                    type="search"
                    placeholder={placeholder}
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                    onKeyPress={handleSearchKeyPress}
                    className="w-full pl-9 md:pl-10 pr-8 h-9 md:h-10 rounded-full bg-muted/50 border-muted text-sm"
                />
                {searchInput && (
                    <button
                        onClick={handleClear}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 p-1"
                    >
                        <X className="w-4 h-4" />
                    </button>
                )}
            </div>
        );
    }

    return (
        <div className={`relative flex-1 max-w-md ${className}`}>
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
            <Input
                type="search"
                placeholder={placeholder}
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                onKeyPress={handleSearchKeyPress}
                className="w-full pl-10 pr-8 h-10 rounded-full bg-muted/50 border-muted"
            />
            {searchInput && (
                <button
                    onClick={handleClear}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 p-1"
                >
                    <X className="w-4 h-4" />
                </button>
            )}
        </div>
    );
}

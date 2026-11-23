"use client";

import React, { useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Search,
  Mail,
  Tv,
  HardDrive,
  FileText,
  Calendar,
  Video,
  MapPin,
  Image as ImageIcon,
  Languages,
  CheckSquare,
  Sparkles,
  ExternalLink,
  User,
  ShieldCheck,
} from "lucide-react";
import { GoogleAccount, DEFAULT_GOOGLE_SERVICES, GoogleServiceItem } from "./browser.types";
import { soundManager } from "@/lib/sound";
import { GoogleLogoIcon } from "./BrowserGoogleAuthModal";

interface BrowserGoogleAppsMenuProps {
  isOpen: boolean;
  onClose: () => void;
  account: GoogleAccount;
  onOpenAuthModal: () => void;
  onNavigate: (url: string) => void;
}

const renderServiceIcon = (iconName: string, color: string) => {
  const iconProps = { className: "w-5 h-5", style: { color } };
  switch (iconName) {
    case "Search":
      return <Search {...iconProps} />;
    case "Mail":
      return <Mail {...iconProps} />;
    case "Tv":
      return <Tv {...iconProps} />;
    case "HardDrive":
      return <HardDrive {...iconProps} />;
    case "FileText":
      return <FileText {...iconProps} />;
    case "Calendar":
      return <Calendar {...iconProps} />;
    case "Video":
      return <Video {...iconProps} />;
    case "MapPin":
      return <MapPin {...iconProps} />;
    case "Image":
      return <ImageIcon {...iconProps} />;
    case "Languages":
      return <Languages {...iconProps} />;
    case "CheckSquare":
      return <CheckSquare {...iconProps} />;
    case "Sparkles":
      return <Sparkles {...iconProps} />;
    default:
      return <Sparkles {...iconProps} />;
  }
};

export const BrowserGoogleAppsMenu: React.FC<BrowserGoogleAppsMenuProps> = ({
  isOpen,
  onClose,
  account,
  onOpenAuthModal,
  onNavigate,
}) => {
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSelectService = (service: GoogleServiceItem) => {
    soundManager.playClick();
    onClose();
    if (service.id === "youtube") {
      onNavigate("temple://youtube");
    } else {
      onNavigate(service.url);
    }
  };

  return (
    <AnimatePresence>
      <motion.div
        ref={menuRef}
        initial={{ opacity: 0, scale: 0.95, y: -6 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: -6 }}
        transition={{ duration: 0.16, ease: "easeOut" }}
        className="absolute right-3 top-12 z-50 w-80 bg-[#fdf8e8] border border-[#c2b18c] rounded-2xl shadow-[0_12px_36px_rgba(46,37,21,0.2)] overflow-hidden text-[#2e2515] select-none"
      >
        {/* Account Profile Strip */}
        <div className="p-3.5 bg-[#f7e5c6] border-b border-[#c2b18c]">
          {account.signedIn ? (
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2.5 min-w-0">
                <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-[#4285F4] to-[#34A853] text-white flex items-center justify-center font-bold text-xs shadow-xs shrink-0">
                  {account.initials || "G"}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center space-x-1 text-xs font-bold text-[#2e2515] truncate">
                    <span className="truncate">{account.name}</span>
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  </div>
                  <div className="text-[10px] text-[#8b7c5c] truncate">{account.email}</div>
                </div>
              </div>

              <button
                onClick={() => {
                  soundManager.playClick();
                  onClose();
                  onOpenAuthModal();
                }}
                className="px-2.5 py-1 rounded-md text-[10px] font-semibold bg-[#ebd9b6] hover:bg-[#e2ceab] border border-[#c2b18c] text-[#3f3520] transition-colors shrink-0"
              >
                Manage
              </button>
            </div>
          ) : (
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <GoogleLogoIcon className="w-4 h-4" />
                <span className="text-xs font-semibold text-[#2e2515]">Google Workspace</span>
              </div>
              <button
                onClick={() => {
                  soundManager.playClick();
                  onClose();
                  onOpenAuthModal();
                }}
                className="px-3 py-1 rounded-full text-xs font-semibold bg-[#332a17] hover:bg-[#a8621f] text-[#f6eed8] transition-colors shadow-xs"
              >
                Sign in
              </button>
            </div>
          )}
        </div>

        {/* 3-Column Apps Grid */}
        <div className="p-3 grid grid-cols-3 gap-1.5 max-h-[380px] overflow-y-auto">
          {DEFAULT_GOOGLE_SERVICES.map((service) => (
            <button
              key={service.id}
              onClick={() => handleSelectService(service)}
              className="flex flex-col items-center justify-center p-2.5 rounded-xl hover:bg-[#ebd9b6]/80 border border-transparent hover:border-[#c2b18c] transition-all group"
            >
              <div className="w-10 h-10 rounded-full bg-[#fdf1d6] group-hover:bg-[#ffffff] border border-[#ddceac] flex items-center justify-center shadow-xs mb-1.5 transition-transform group-hover:scale-110">
                {renderServiceIcon(service.iconName, service.color)}
              </div>
              <div className="text-[11px] font-medium text-[#2e2515] group-hover:text-[#a8621f] transition-colors text-center truncate w-full">
                {service.name}
              </div>
              {service.badge && (
                <span className="text-[8px] font-mono uppercase px-1 py-0.2 rounded bg-[#ebd9b6] text-[#8b7c5c] mt-0.5">
                  {service.badge}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Bottom Shortcut to Google Account Settings */}
        <div className="p-2.5 bg-[#f0e6cc] border-t border-[#ddceac] text-center">
          <button
            onClick={() => {
              soundManager.playClick();
              onClose();
              onOpenAuthModal();
            }}
            className="text-[10px] font-semibold text-[#a8621f] hover:underline"
          >
            {account.signedIn ? "Google Account Settings" : "Sign in with existing Gmail"}
          </button>
        </div>
      </motion.div>
    </AnimatePresence>
  );
};

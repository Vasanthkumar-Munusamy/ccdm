"use client";

import React, { useState, useEffect } from "react";
import { Share2, Check, Copy, MoreHorizontal, X } from "lucide-react";

interface ShareButtonProps {
  title: string;
  url?: string;
  compact?: boolean;
  align?: "left" | "right";
}

function stripHtml(html: string): string {
  return (html || "")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;|\u00A0/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

export default function ShareButton({
  title,
  url,
  compact = false,
  align = "right",
}: ShareButtonProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [canNativeShare, setCanNativeShare] = useState(false);

  useEffect(() => {
    setCanNativeShare(typeof navigator !== "undefined" && typeof navigator.share === "function");
  }, []);

  const getShareUrl = (): string => {
    if (typeof window === "undefined") return url || "";
    if (!url) return window.location.href;
    if (url.startsWith("http://") || url.startsWith("https://")) return url;
    return `${window.location.origin}${url.startsWith("/") ? "" : "/"}${url}`;
  };

  const cleanTitle = stripHtml(title) || "Christian Caste Disclaimers Movement";

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3000);
  };

  const handleCopyLink = async () => {
    const shareUrl = getShareUrl();
    const copyContent = cleanTitle ? `${cleanTitle}\n${shareUrl}` : shareUrl;
    try {
      await navigator.clipboard.writeText(copyContent);
      setCopied(true);
      showToast("Question & link copied to clipboard!");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      showToast("Could not copy link automatically.");
    }
  };

  const handleNativeShare = async () => {
    const shareUrl = getShareUrl();
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({
          title: cleanTitle,
          text: cleanTitle,
          url: shareUrl,
        });
        setIsOpen(false);
      } catch (err: any) {
        if (err?.name !== "AbortError") {
          handleCopyLink();
        }
      }
    }
  };

  const handleSocialShare = (platform: "whatsapp" | "facebook" | "telegram" | "twitter") => {
    const shareUrl = getShareUrl();
    const encodedUrl = encodeURIComponent(shareUrl);
    const encodedText = encodeURIComponent(`${cleanTitle}\n${shareUrl}`);
    const encodedTitleOnly = encodeURIComponent(cleanTitle);

    let target = "";
    switch (platform) {
      case "whatsapp":
        target = `https://wa.me/?text=${encodedText}`;
        break;
      case "facebook":
        target = `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}&quote=${encodedTitleOnly}`;
        break;
      case "telegram":
        target = `https://t.me/share/url?url=${encodedUrl}&text=${encodedTitleOnly}`;
        break;
      case "twitter":
        target = `https://twitter.com/intent/tweet?text=${encodedTitleOnly}&url=${encodedUrl}`;
        break;
    }

    window.open(target, "_blank", "noopener,noreferrer");
    setIsOpen(false);
  };

  const handleInstagramShare = async () => {
    const shareUrl = getShareUrl();
    try {
      await navigator.clipboard.writeText(`${cleanTitle}\n${shareUrl}`);
    } catch {}

    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({
          title: cleanTitle,
          text: cleanTitle,
          url: shareUrl,
        });
        setIsOpen(false);
        return;
      } catch (err: any) {
        if (err?.name === "AbortError") return;
      }
    }

    showToast("Link copied! Paste it in Instagram to share.");
    window.open("https://www.instagram.com/", "_blank", "noopener,noreferrer");
    setIsOpen(false);
  };

  return (
    <div className="relative inline-block text-left">
      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setIsOpen((prev) => !prev);
        }}
        className={
          compact
            ? "px-2.5 py-1 text-xs font-semibold rounded bg-pink-50 text-[#c2185b] hover:bg-pink-100 border border-pink-200 transition-colors flex items-center gap-1 cursor-pointer"
            : "bg-white hover:bg-pink-50 text-[#c2185b] border border-pink-200 text-xs sm:text-sm font-semibold py-1.5 px-3.5 rounded-lg shadow-xs flex items-center gap-1.5 transition-colors cursor-pointer"
        }
        title="Share this question & answer"
        aria-expanded={isOpen}
      >
        <Share2 className={compact ? "w-3.5 h-3.5" : "w-4 h-4"} />
        <span className={compact ? "hidden sm:inline" : ""}>Share</span>
      </button>

      {/* Toast confirmation */}
      {toastMsg && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-[10001] bg-slate-900 text-white text-xs sm:text-sm font-medium px-4 py-2.5 rounded-xl shadow-xl border border-slate-700 whitespace-nowrap animate-in fade-in duration-150">
          {toastMsg}
        </div>
      )}

      {/* Backdrop & Share Popover/Sheet */}
      {isOpen && (
        <>
          <div
            className="fixed inset-0 z-[9998] bg-black/35 sm:bg-transparent"
            onClick={(e) => {
              e.stopPropagation();
              setIsOpen(false);
            }}
          />

          <div
            onClick={(e) => e.stopPropagation()}
            className={`fixed inset-x-3 bottom-4 sm:inset-x-auto sm:bottom-auto sm:absolute sm:mt-2 ${
              align === "left" ? "sm:left-0" : "sm:right-0"
            } z-[9999] sm:w-64 bg-white rounded-2xl shadow-2xl border border-pink-100 p-3 text-slate-800 animate-in fade-in zoom-in-95 duration-150`}
          >
            <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-100 px-1">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
                Share this Q&A
              </span>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="text-slate-400 hover:text-slate-700 p-1 rounded-full hover:bg-slate-100 cursor-pointer"
                aria-label="Close share menu"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-1">
              {/* WhatsApp */}
              <button
                type="button"
                onClick={() => handleSocialShare("whatsapp")}
                className="flex items-center gap-3 w-full px-3 py-2 text-sm font-medium text-slate-700 hover:bg-emerald-50 hover:text-emerald-800 rounded-xl transition-colors cursor-pointer text-left"
              >
                <span className="w-7 h-7 rounded-full bg-[#25D366] text-white flex items-center justify-center flex-shrink-0">
                  <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                    <path d="M12.031 2c-5.516 0-9.969 4.453-9.969 9.969 0 1.766.469 3.484 1.344 5l-1.406 5.156 5.281-1.375c1.469.797 3.109 1.219 4.75 1.219 5.516 0 9.969-4.453 9.969-9.969s-4.453-10-9.969-10zm5.813 14.125c-.25.703-1.438 1.344-2 1.438-.531.078-1.219.109-1.969-.125-.469-.156-1.063-.359-1.828-.688-3.188-1.375-5.266-4.609-5.422-4.813-.156-.219-1.297-1.719-1.297-3.281 0-1.563.813-2.328 1.109-2.641.297-.313.641-.391.859-.391.219 0 .422.016.609.016.188 0 .453-.078.703.531.266.641.891 2.188.969 2.344.078.156.125.344.016.563-.109.219-.156.344-.313.531-.156.188-.328.406-.469.547-.156.156-.328.328-.141.641.188.313.844 1.391 1.813 2.25 1.25 1.109 2.297 1.453 2.609 1.609.313.156.5.125.688-.094.188-.219.797-.938 1.016-1.25.219-.313.438-.266.734-.156.297.109 1.891.891 2.219 1.047.328.156.547.234.625.375.078.141.078.813-.172 1.516z" />
                  </svg>
                </span>
                <span>WhatsApp</span>
              </button>

              {/* Facebook */}
              <button
                type="button"
                onClick={() => handleSocialShare("facebook")}
                className="flex items-center gap-3 w-full px-3 py-2 text-sm font-medium text-slate-700 hover:bg-blue-50 hover:text-blue-800 rounded-xl transition-colors cursor-pointer text-left"
              >
                <span className="w-7 h-7 rounded-full bg-[#1877F2] text-white flex items-center justify-center flex-shrink-0">
                  <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                    <path d="M22.675 0h-21.35c-.732 0-1.325.593-1.325 1.325v21.351c0 .731.593 1.324 1.325 1.324h11.495v-9.294h-3.128v-3.622h3.128v-2.671c0-3.1 1.893-4.788 4.659-4.788 1.325 0 2.463.099 2.795.143v3.24l-1.918.001c-1.504 0-1.795.715-1.795 1.763v2.313h3.587l-.467 3.622h-3.12v9.293h6.116c.73 0 1.323-.593 1.323-1.325v-21.35c0-.732-.593-1.325-1.325-1.325z" />
                  </svg>
                </span>
                <span>Facebook</span>
              </button>

              {/* Instagram */}
              <button
                type="button"
                onClick={handleInstagramShare}
                className="flex items-center gap-3 w-full px-3 py-2 text-sm font-medium text-slate-700 hover:bg-pink-50 hover:text-pink-800 rounded-xl transition-colors cursor-pointer text-left"
              >
                <span className="w-7 h-7 rounded-full bg-gradient-to-tr from-[#F58529] via-[#DD2A7B] to-[#8134AF] text-white flex items-center justify-center flex-shrink-0">
                  <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                    <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
                  </svg>
                </span>
                <span>Instagram</span>
              </button>

              {/* Telegram */}
              <button
                type="button"
                onClick={() => handleSocialShare("telegram")}
                className="flex items-center gap-3 w-full px-3 py-2 text-sm font-medium text-slate-700 hover:bg-sky-50 hover:text-sky-800 rounded-xl transition-colors cursor-pointer text-left"
              >
                <span className="w-7 h-7 rounded-full bg-[#229ED9] text-white flex items-center justify-center flex-shrink-0">
                  <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
                    <path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z" />
                  </svg>
                </span>
                <span>Telegram</span>
              </button>

              {/* X / Twitter */}
              <button
                type="button"
                onClick={() => handleSocialShare("twitter")}
                className="flex items-center gap-3 w-full px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 hover:text-slate-900 rounded-xl transition-colors cursor-pointer text-left"
              >
                <span className="w-7 h-7 rounded-full bg-slate-900 text-white flex items-center justify-center flex-shrink-0">
                  <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
                    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                  </svg>
                </span>
                <span>X (Twitter)</span>
              </button>

              <div className="my-1 border-t border-slate-100" />

              {/* Copy Link */}
              <button
                type="button"
                onClick={handleCopyLink}
                className="flex items-center gap-3 w-full px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer text-left"
              >
                <span className="w-7 h-7 rounded-full bg-slate-100 text-slate-700 flex items-center justify-center flex-shrink-0">
                  {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                </span>
                <span>{copied ? "Copied!" : "Copy Link"}</span>
              </button>

              {/* Native OS Share Sheet (Other apps) */}
              {canNativeShare && (
                <button
                  type="button"
                  onClick={handleNativeShare}
                  className="flex items-center gap-3 w-full px-3 py-2 text-sm font-medium text-[#c2185b] hover:bg-pink-50 rounded-xl transition-colors cursor-pointer text-left"
                >
                  <span className="w-7 h-7 rounded-full bg-pink-100 text-[#c2185b] flex items-center justify-center flex-shrink-0">
                    <MoreHorizontal className="w-4 h-4" />
                  </span>
                  <span>More Apps...</span>
                </button>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

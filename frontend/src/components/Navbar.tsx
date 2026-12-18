"use client";

import Link from "next/link";
import { useState, useEffect } from "react";
import Script from "next/script";
import { useAuth } from "@/context/AuthContext";
import { useAdmin } from "@/context/AdminContext";
import { warmUpBackend } from "@/config/api";

export default function Navbar() {
  const [qaOpen, setQaOpen] = useState(false);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [audioOpen, setAudioOpen] = useState(false);
  const [servicesOpen, setServicesOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [hasTranslateBanner, setHasTranslateBanner] = useState(false);
  const { user, logout } = useAuth();
  const { isAdmin, logoutAdmin, openLoginModal } = useAdmin();

  // Wake up Render backend in background on first page load
  useEffect(() => {
    warmUpBackend();
  }, []);

  // Fix for Google Translate leaving an empty space at the top when the popup is closed.
  useEffect(() => {
    (window as any).googleTranslateElementInit = () => {
      if ((window as any).google && (window as any).google.translate) {
        new (window as any).google.translate.TranslateElement(
          {
            pageLanguage: 'ta',
            includedLanguages: 'en,ta,ml,kn,te,hi'
          },
          'google_translate_element'
        );
      }
    };

    const fixGoogleTranslateGap = setInterval(() => {
      const isTranslated = document.documentElement.classList.contains('translated-ltr') ||
        document.documentElement.classList.contains('translated-rtl');

      const banner = document.querySelector('.goog-te-banner-frame, .skiptranslate > iframe') as HTMLElement;
      const isBannerVisible = banner && window.getComputedStyle(banner).display !== 'none' && banner.offsetHeight > 0;

      const isActive = isTranslated || !!isBannerVisible;
      setHasTranslateBanner(isActive);

      if (!isActive) {
        if (document.documentElement.style.top) {
          document.documentElement.style.top = '';
        }
        if (document.body.style.top) {
          document.body.style.top = '';
        }
      }
    }, 300);

    return () => clearInterval(fixGoogleTranslateGap);
  }, []);

  return (
    <>
      <Script
        src="//translate.google.com/translate_a/element.js?cb=googleTranslateElementInit"
        strategy="lazyOnload"
      />
      <nav
        className="sticky w-full z-50 bg-gradient-to-r from-[#d81b60] to-[#c2185b] text-white shadow-md transition-all duration-300"
        style={{ top: hasTranslateBanner ? '40px' : '0px' }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between xl:justify-center h-16 xl:h-12 items-center">

            {/* Mobile Menu Button */}
            <div className="flex items-center xl:hidden">
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="text-white hover:text-pink-200 focus:outline-none p-2"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  {mobileMenuOpen ? (
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  ) : (
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                  )}
                </svg>
              </button>
              <span className="font-bold ml-2 xl:hidden notranslate">CCDM</span>
            </div>

            {/* Desktop Navigation */}
            <div className="hidden xl:flex items-center space-x-6 text-sm font-medium h-full">
              <Link href="/" className="hover:text-pink-200 transition-colors">Home</Link>

              {/* Gallery Dropdown */}
              <div className="relative h-full flex items-center" onMouseEnter={() => setGalleryOpen(true)} onMouseLeave={() => setGalleryOpen(false)}>
                <button className="flex items-center hover:text-pink-200 transition-colors focus:outline-none">
                  Gallery <span className="ml-1 text-[10px]">▼</span>
                </button>
                {galleryOpen && (
                  <div className="absolute top-full left-0 w-40 bg-[#c2185b] rounded-b shadow-lg py-2">
                    <Link href="/pictures" className="block px-4 py-2 hover:bg-[#ad1457] text-white">Pictures</Link>
                    <div className="relative" onMouseEnter={() => setAudioOpen(true)} onMouseLeave={() => setAudioOpen(false)}>
                      <button className="w-full text-left flex items-center justify-between px-4 py-2 hover:bg-[#ad1457] text-white focus:outline-none">
                        Audios <span className="text-[10px]">▶</span>
                      </button>
                      {audioOpen && (
                        <div className="absolute top-0 left-full w-56 bg-[#c2185b] rounded shadow-lg py-2 ml-0.5">
                          <Link href="/audios/nilaiyana-singasanam" className="block px-4 py-2 hover:bg-[#ad1457] text-white">நிலையான சிங்காசனம்</Link>
                          <Link href="/audios/evarum-virumbum-iniya-deivam" className="block px-4 py-2 hover:bg-[#ad1457] text-white">எவரும் விரும்பும் இனிய தெய்வம்</Link>
                          <Link href="/audios/suttha-kanna" className="block px-4 py-2 hover:bg-[#ad1457] text-white">சுத்த கண்ணா</Link>
                        </div>
                      )}
                    </div>
                    <Link href="/videos" className="block px-4 py-2 hover:bg-[#ad1457] text-white">Videos</Link>
                  </div>
                )}
              </div>

              {/* Q&A Dropdown */}
              <div className="relative h-full flex items-center" onMouseEnter={() => setQaOpen(true)} onMouseLeave={() => setQaOpen(false)}>
                <button className="flex items-center hover:text-pink-200 transition-colors focus:outline-none">
                  Questions & Answers <span className="ml-1 text-[10px]">▼</span>
                </button>
                {qaOpen && (
                  <div className="absolute top-full left-0 w-56 bg-[#c2185b] rounded-b shadow-lg py-2">
                    <Link href="/hindus-questions" className="block px-4 py-2 hover:bg-[#ad1457] text-white whitespace-nowrap">Hindu's Questions</Link>
                    <Link href="/christians-questions" className="block px-4 py-2 hover:bg-[#ad1457] text-white whitespace-nowrap">Christian's Questions</Link>
                    <Link href="/caste-denial-questions" className="block px-4 py-2 hover:bg-[#ad1457] text-white whitespace-nowrap">Caste Denial Questions</Link>
                  </div>
                )}
              </div>

              {/* Services Dropdown */}
              <div className="relative h-full flex items-center" onMouseEnter={() => setServicesOpen(true)} onMouseLeave={() => setServicesOpen(false)}>
                <button className="flex items-center hover:text-pink-200 transition-colors focus:outline-none">
                  Services <span className="ml-1 text-[10px]">▼</span>
                </button>
                {servicesOpen && (
                  <div className="absolute top-full left-0 w-40 bg-[#c2185b] rounded-b shadow-lg py-2">
                    <Link href="/services/blood-bank" className="block px-4 py-2 hover:bg-[#ad1457] text-white">Blood Bank</Link>
                    <Link href="/services/matrimony" className="block px-4 py-2 hover:bg-[#ad1457] text-white">Matrimony</Link>
                  </div>
                )}
              </div>

              <Link href="/support-us" className="hover:text-pink-200 transition-colors">Support us</Link>
              <Link href="/contact-us" className="hover:text-pink-200 transition-colors">Contact us</Link>
              <Link href="/articles" className="hover:text-pink-200 transition-colors">Articles</Link>

              {isAdmin ? (
                <div className="flex items-center space-x-2 border-l border-[#d81b60] pl-4 ml-2">
                  <div className="flex items-center gap-1.5 bg-[#880e4f] text-pink-100 text-xs px-2.5 py-1 rounded-full border border-pink-400/40">
                    <span className="font-semibold">👑 Admin Mode</span>
                    <button
                      onClick={logoutAdmin}
                      className="text-white hover:text-pink-200 underline font-semibold ml-1 cursor-pointer"
                      title="Exit Admin Mode"
                    >
                      Exit
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  onClick={openLoginModal}
                  title="Admin Login"
                  className="text-pink-300 hover:text-white p-1 rounded-full transition-colors text-xs flex items-center gap-1 opacity-70 hover:opacity-100 cursor-pointer ml-1"
                >
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                  </svg>
                  <span className="text-[11px] hidden xl:inline">Admin</span>
                </button>
              )}

              {user ? (
                <div className="flex items-center space-x-4 border-l border-[#d81b60] pl-4 ml-2">
                  <span className="text-pink-100 hidden lg:inline">Hi, {user.name}</span>
                  <button onClick={logout} className="hover:text-pink-200 transition-colors">Logout</button>
                </div>
              ) : (
                <div className="flex items-center space-x-4 border-l border-[#d81b60] pl-4 ml-2">
                  <Link href="/login" className="hover:text-pink-200 transition-colors">Login</Link>
                  <Link href="/register" className="bg-white text-[#c2185b] px-3 py-1 rounded-full hover:bg-pink-100 transition-colors">Sign Up</Link>
                </div>
              )}
            </div>

            {/* Google Translate Element (Shared) */}
            <div className="flex items-center ml-2 md:ml-6 flex-shrink-0 pt-3.5">
              <div id="google_translate_element" className="min-h-[30px] overflow-hidden flex items-center" style={{ maxWidth: '140px' }}></div>
            </div>

          </div>
        </div>

        {/* Mobile Navigation Menu */}
        {mobileMenuOpen && (
          <div className="xl:hidden bg-[#c2185b] border-t border-pink-700">
            <div className="px-4 pt-2 pb-4 space-y-1">
              <Link href="/" className="block px-3 py-2 rounded hover:bg-[#ad1457] font-medium" onClick={() => setMobileMenuOpen(false)}>Home</Link>

              <div className="px-3 py-2 font-medium border-b border-pink-700 text-pink-200">Gallery</div>
              <div className="pl-6 space-y-1">
                <Link href="/pictures" className="block px-3 py-2 text-sm hover:bg-[#ad1457]" onClick={() => setMobileMenuOpen(false)}>Pictures</Link>
                <div className="space-y-1 pb-1">
                  <div className="px-3 py-1 text-sm font-semibold text-pink-200">Audios:</div>
                  <div className="pl-4 space-y-1 border-l-2 border-[#ad1457] ml-3">
                    <Link href="/audios/nilaiyana-singasanam" className="block px-3 py-2 text-sm hover:bg-[#ad1457]" onClick={() => setMobileMenuOpen(false)}>நிலையான சிங்காசனம்</Link>
                    <Link href="/audios/evarum-virumbum-iniya-deivam" className="block px-3 py-2 text-sm hover:bg-[#ad1457]" onClick={() => setMobileMenuOpen(false)}>எவரும் விரும்பும் இனிய தெய்வம்</Link>
                    <Link href="/audios/suttha-kanna" className="block px-3 py-2 text-sm hover:bg-[#ad1457]" onClick={() => setMobileMenuOpen(false)}>சுத்த கண்ணா</Link>
                  </div>
                </div>
                <Link href="/videos" className="block px-3 py-2 text-sm hover:bg-[#ad1457]" onClick={() => setMobileMenuOpen(false)}>Videos</Link>
              </div>

              <div className="px-3 py-2 font-medium border-b border-pink-700 text-pink-200 mt-2">Questions & Answers</div>
              <div className="pl-6 space-y-1">
                <Link href="/hindus-questions" className="block px-3 py-2 text-sm hover:bg-[#ad1457]" onClick={() => setMobileMenuOpen(false)}>Hindu's Questions</Link>
                <Link href="/christians-questions" className="block px-3 py-2 text-sm hover:bg-[#ad1457]" onClick={() => setMobileMenuOpen(false)}>Christian's Questions</Link>
                <Link href="/caste-denial-questions" className="block px-3 py-2 text-sm hover:bg-[#ad1457]" onClick={() => setMobileMenuOpen(false)}>Caste Denial Questions</Link>
              </div>

              <div className="px-3 py-2 font-medium border-b border-pink-700 text-pink-200 mt-2">Services</div>
              <div className="pl-6 space-y-1">
                <Link href="/services/blood-bank" className="block px-3 py-2 text-sm hover:bg-[#ad1457]" onClick={() => setMobileMenuOpen(false)}>Blood Bank</Link>
                <Link href="/services/matrimony" className="block px-3 py-2 text-sm hover:bg-[#ad1457]" onClick={() => setMobileMenuOpen(false)}>Matrimony</Link>
              </div>

              <Link href="/support-us" className="block px-3 py-2 rounded hover:bg-[#ad1457] font-medium mt-2" onClick={() => setMobileMenuOpen(false)}>Support us</Link>
              <Link href="/contact-us" className="block px-3 py-2 rounded hover:bg-[#ad1457] font-medium" onClick={() => setMobileMenuOpen(false)}>Contact us</Link>
              <Link href="/articles" className="block px-3 py-2 rounded hover:bg-[#ad1457] font-medium" onClick={() => setMobileMenuOpen(false)}>Articles</Link>

              <div className="border-t border-pink-700 mt-2 pt-2">
                {isAdmin ? (
                  <div className="px-3 py-2 flex items-center justify-between bg-[#880e4f] rounded mt-2">
                    <span className="text-xs font-semibold text-pink-100">👑 Admin Mode Active</span>
                    <button
                      onClick={() => { logoutAdmin(); setMobileMenuOpen(false); }}
                      className="text-xs text-white underline font-semibold"
                    >
                      Exit Admin
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => { openLoginModal(); setMobileMenuOpen(false); }}
                    className="block w-full text-left px-3 py-2 rounded hover:bg-[#ad1457] text-xs text-pink-200 mt-2 font-medium"
                  >
                    🔐 Admin Login
                  </button>
                )}
                {user ? (
                  <>
                    <div className="px-3 py-2 text-pink-200">Hi, {user.name}</div>
                    <button
                      onClick={() => { logout(); setMobileMenuOpen(false); }}
                      className="block w-full text-left px-3 py-2 rounded hover:bg-[#ad1457] font-medium"
                    >
                      Logout
                    </button>
                  </>
                ) : (
                  <>
                    <Link href="/login" className="block px-3 py-2 rounded hover:bg-[#ad1457] font-medium" onClick={() => setMobileMenuOpen(false)}>Login</Link>
                    <Link href="/register" className="block px-3 py-2 rounded hover:bg-[#ad1457] font-medium" onClick={() => setMobileMenuOpen(false)}>Sign Up</Link>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </nav>
    </>
  );
}

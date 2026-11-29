"use client";

import React, { useId, useState, useEffect, useRef } from "react";
import dynamic from "next/dynamic";
import "react-quill-new/dist/quill.snow.css";

const ReactQuill = dynamic(() => import("react-quill-new"), { ssr: false });

const PRESET_COLORS = [
  "#000000", // Black
  "#4b5563", // Dark Gray
  "#9ca3af", // Light Gray
  "#ffffff", // White
  "#c2185b", // Brand Pink
  "#881337", // Maroon
  "#dc2626", // Red
  "#ea580c", // Orange
  "#d97706", // Amber
  "#ca8a04", // Yellow
  "#16a34a", // Green
  "#0d9488", // Teal
  "#0284c7", // Sky Blue
  "#2563eb", // Blue
  "#7c3aed", // Violet
  "#c026d3", // Magenta
];

const quillModules = {
  toolbar: {
    container: [
      [{ header: [1, 2, 3, 4, 5, 6, false] }],
      ["bold", "italic", "underline", "strike"],
      ["color", "background"],
      [{ align: [] }],
      [{ list: "ordered" }, { list: "bullet" }],
      ["clean"],
    ],
    handlers: {
      color: function () {
        // @ts-ignore
        const wrapper = this.quill?.container?.closest(".rich-text-wrapper");
        if (wrapper) {
          wrapper.dispatchEvent(
            // @ts-ignore
            new CustomEvent("open-color-div", { detail: { type: "color", quill: this.quill } })
          );
        }
      },
      background: function () {
        // @ts-ignore
        const wrapper = this.quill?.container?.closest(".rich-text-wrapper");
        if (wrapper) {
          wrapper.dispatchEvent(
            // @ts-ignore
            new CustomEvent("open-color-div", { detail: { type: "background", quill: this.quill } })
          );
        }
      },
    },
  },
};

interface RichTextEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  minHeight?: string;
  maxHeight?: string;
  className?: string;
}

export default function RichTextEditor({
  value,
  onChange,
  placeholder,
  minHeight = "70px",
  maxHeight = "450px",
  className = "",
}: RichTextEditorProps) {
  const reactId = useId();
  const editorClass = "rte-" + reactId.replace(/[^a-zA-Z0-9_-]/g, "");

  const wrapperRef = useRef<HTMLDivElement>(null);
  const colorDivRef = useRef<HTMLDivElement>(null);
  const savedSelectionRef = useRef<{ index: number; length: number } | null>(null);

  const [activeQuill, setActiveQuill] = useState<any>(null);
  const [isColorDivOpen, setIsColorDivOpen] = useState(false);
  const [colorType, setColorType] = useState<"color" | "background">("color");
  const [customColors, setCustomColors] = useState<string[]>([]);
  const [hexInput, setHexInput] = useState("");

  // Load saved custom colors from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem("ccdm_custom_colors");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setCustomColors(parsed);
          return;
        }
      }
    } catch (e) {}

    // Default suggestions if none stored yet
    setCustomColors(["#c2185b", "#881337", "#2563eb", "#16a34a", "#dc2626"]);
  }, []);

  // Save a custom color to state & localStorage
  const addCustomColor = (color: string) => {
    const normalized = color.toLowerCase();
    setCustomColors((prev) => {
      const filtered = prev.filter((c) => c.toLowerCase() !== normalized);
      const updated = [normalized, ...filtered].slice(0, 16);
      try {
        localStorage.setItem("ccdm_custom_colors", JSON.stringify(updated));
      } catch (e) {
        console.error("Failed to save custom color to localStorage", e);
      }
      return updated;
    });
  };

  // Listen for toolbar button clicks to open Color Div
  useEffect(() => {
    const wrapper = wrapperRef.current;
    if (!wrapper) return;

    const handleOpenColorDiv = (e: any) => {
      const { type, quill } = e.detail;
      setActiveQuill(quill);
      setColorType(type);
      if (quill) {
        const sel = quill.getSelection();
        if (sel) {
          savedSelectionRef.current = sel;
        }
      }
      setIsColorDivOpen(true);
    };

    wrapper.addEventListener("open-color-div", handleOpenColorDiv);

    // Label toolbar buttons with clear icons
    const colorBtn = wrapper.querySelector("button.ql-color");
    if (colorBtn && !colorBtn.innerHTML.includes("Text Color")) {
      colorBtn.innerHTML =
        '<span style="font-weight:bold; color:#ff0000; font-size: 14px; text-decoration:underline;">A</span>';
      (colorBtn as HTMLElement).title = "Text Color";
    }

    const bgBtn = wrapper.querySelector("button.ql-background");
    if (bgBtn && !bgBtn.innerHTML.includes("Background Color")) {
      bgBtn.innerHTML =
        '<span style="font-weight:bold; background-color:#ffeb3b; color:#000; padding:0 3px; border-radius: 2px; font-size: 12px;">Bg</span>';
      (bgBtn as HTMLElement).title = "Background Color";
    }

    return () => {
      wrapper.removeEventListener("open-color-div", handleOpenColorDiv);
    };
  }, []);

  // Apply chosen color to the editor
  const applyColor = (colorValue: string | false) => {
    if (activeQuill) {
      activeQuill.focus();
      if (savedSelectionRef.current) {
        activeQuill.setSelection(
          savedSelectionRef.current.index,
          savedSelectionRef.current.length
        );
      }
      activeQuill.format(colorType, colorValue);

      if (typeof colorValue === "string") {
        let formattedColor = colorValue.trim();
        if (!formattedColor.startsWith("#") && /^[0-9A-Fa-f]{3,6}$/.test(formattedColor)) {
          formattedColor = "#" + formattedColor;
        }
        addCustomColor(formattedColor);
      }
    }
    setIsColorDivOpen(false);
  };

  return (
    <div
      ref={wrapperRef}
      className={`rich-text-wrapper ${editorClass} relative bg-white text-slate-900 border border-slate-300 rounded-lg ${className}`}
    >
      <style jsx global>{`
        .${editorClass} .ql-toolbar.ql-snow {
          border: none;
          border-bottom: 1px solid #e2e8f0;
          background: #f8fafc;
          padding: 4px 8px;
          border-top-left-radius: 0.5rem;
          border-top-right-radius: 0.5rem;
        }
        .${editorClass} .ql-container.ql-snow {
          border: none;
          font-family: inherit;
          font-size: 0.95rem;
          border-bottom-left-radius: 0.5rem;
          border-bottom-right-radius: 0.5rem;
        }
        .${editorClass} .ql-editor {
          min-height: ${minHeight};
          max-height: ${maxHeight};
          overflow-y: auto;
          line-height: 1.6;
        }
        .${editorClass} .ql-editor.ql-blank::before {
          font-style: normal;
          color: #94a3b8;
        }
      `}</style>

      <ReactQuill
        theme="snow"
        value={value || ""}
        onChange={onChange}
        modules={quillModules}
        placeholder={placeholder}
      />

      {/* Backdrop for closing Color Div */}
      {isColorDivOpen && (
        <div
          className="fixed inset-0 z-40"
          onClick={() => setIsColorDivOpen(false)}
        />
      )}

      {/* Color Div Popover */}
      {isColorDivOpen && (
        <div
          ref={colorDivRef}
          className="absolute top-10 left-2 sm:left-4 z-50 w-72 sm:w-80 bg-white rounded-2xl shadow-2xl border border-slate-200 p-3.5 sm:p-4 text-slate-800 animate-in fade-in zoom-in-95 duration-100 select-none"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-100">
            <div className="flex items-center gap-1.5 font-bold text-xs text-slate-800 uppercase tracking-wider">
              <span>{colorType === "color" ? "🎨" : "🖌️"}</span>
              <span>{colorType === "color" ? "Text Color" : "Background Highlight"}</span>
            </div>
            <button
              type="button"
              onClick={() => setIsColorDivOpen(false)}
              className="text-slate-400 hover:text-slate-700 text-sm font-bold p-1 rounded-full hover:bg-slate-100 transition-colors cursor-pointer"
            >
              ✕
            </button>
          </div>

          {/* Preset Swatches Grid */}
          <div className="mb-3">
            <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
              Preset Colors
            </div>
            <div className="grid grid-cols-8 gap-1.5">
              {PRESET_COLORS.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => applyColor(hex)}
                  className="w-7 h-7 rounded-md border border-slate-300 shadow-xs hover:scale-110 hover:shadow-md transition-all cursor-pointer relative"
                  style={{ backgroundColor: hex }}
                  title={hex}
                >
                  {hex.toLowerCase() === "#ffffff" && (
                    <span className="absolute inset-0 flex items-center justify-center text-[9px] text-slate-400 font-bold">
                      ·
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* Custom / Previously Used Colors Row */}
          <div className="pt-2.5 border-t border-slate-100">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[11px] font-bold text-slate-700 uppercase tracking-wider">
                Custom Colors ({customColors.length})
              </span>
              {customColors.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setCustomColors([]);
                    try {
                      localStorage.removeItem("ccdm_custom_colors");
                    } catch (e) {}
                  }}
                  className="text-[10px] text-slate-400 hover:text-red-600 transition-colors cursor-pointer"
                  title="Clear saved custom colors"
                >
                  Clear all
                </button>
              )}
            </div>

            {customColors.length === 0 ? (
              <div className="text-xs text-slate-400 italic py-1">
                No custom colors yet. Pick one below!
              </div>
            ) : (
              <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto p-1.5 bg-slate-50 rounded-lg border border-slate-200">
                {customColors.map((color, index) => (
                  <button
                    key={`${color}-${index}`}
                    type="button"
                    onClick={() => applyColor(color)}
                    className="w-7 h-7 rounded-md border border-slate-300 shadow-xs hover:scale-110 hover:shadow-md transition-all cursor-pointer flex-shrink-0 relative"
                    style={{ backgroundColor: color }}
                    title={color}
                  >
                    {color.toLowerCase() === "#ffffff" && (
                      <span className="absolute inset-0 flex items-center justify-center text-[9px] text-slate-400 font-bold">
                        ·
                      </span>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Pick Custom Color via Native Dialog or Hex */}
          <div className="mt-3 pt-2.5 border-t border-slate-100 flex flex-col gap-2">
            <label className="flex items-center justify-center gap-2 bg-pink-50 hover:bg-pink-100 border border-pink-200 text-[#c2185b] text-xs font-semibold py-2 px-3 rounded-lg cursor-pointer transition-colors shadow-xs active:scale-98">
              <span>🎨</span>
              <span>Pick Custom Color...</span>
              <input
                type="color"
                onChange={(e) => {
                  if (e.target.value) {
                    applyColor(e.target.value);
                  }
                }}
                className="sr-only"
              />
            </label>

            {/* Direct Hex Code Input */}
            <div className="flex items-center gap-1.5">
              <div className="relative flex-1">
                <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                  #
                </span>
                <input
                  type="text"
                  placeholder="c2185b"
                  value={hexInput.replace(/^#/, "")}
                  onChange={(e) => setHexInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      const clean = hexInput.trim().replace(/^#/, "");
                      if (/^[0-9A-Fa-f]{3,6}$/.test(clean)) {
                        applyColor("#" + clean);
                        setHexInput("");
                      }
                    }
                  }}
                  className="w-full text-xs border border-slate-300 rounded-lg pl-6 pr-2 py-1.5 text-slate-800 uppercase focus:outline-none focus:ring-1 focus:ring-[#c2185b]"
                />
              </div>
              <button
                type="button"
                onClick={() => {
                  const clean = hexInput.trim().replace(/^#/, "");
                  if (/^[0-9A-Fa-f]{3,6}$/.test(clean)) {
                    applyColor("#" + clean);
                    setHexInput("");
                  }
                }}
                className="text-xs bg-[#c2185b] hover:bg-[#ad1457] text-white font-semibold px-3 py-1.5 rounded-lg transition-colors cursor-pointer shadow-xs"
              >
                Apply
              </button>
            </div>
          </div>

          {/* Footer Actions */}
          <div className="mt-2.5 pt-2 border-t border-slate-100 flex justify-between items-center text-xs">
            <button
              type="button"
              onClick={() => applyColor(false)}
              className="text-slate-500 hover:text-red-600 transition-colors font-medium cursor-pointer"
            >
              ✕ Remove {colorType === "color" ? "color" : "highlight"}
            </button>
            <button
              type="button"
              onClick={() => setIsColorDivOpen(false)}
              className="text-slate-600 hover:text-slate-900 font-semibold px-2 py-1 rounded hover:bg-slate-100 transition-colors cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

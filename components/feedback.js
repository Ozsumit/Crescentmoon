"use client";

import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Send, Star, Bug, Lightbulb, CheckCircle2, X } from "lucide-react";
import useSettingsStore from "@/components/settings-store";
import { FEEDBACK_THEMES } from "@/lib/feedback-themes";

// ==========================================
// 1. SHARED MICRO COMPONENTS
// ==========================================

const TypeChip = ({ active, onClick, icon: Icon, label }) => (
  <button
    type="button"
    onClick={onClick}
    className={`
      relative flex flex-1 min-w-0 items-center justify-center
      gap-1.5 overflow-hidden rounded-lg border
      px-2 py-2.5 sm:py-2
      text-[11px] sm:text-xs font-bold uppercase tracking-widest
      transition-colors duration-200
      min-h-[44px]
      ${
        active
          ? "border-primary bg-primary text-primary-foreground"
          : "border-border bg-transparent text-muted-foreground hover:bg-foreground/5"
      }
    `}
  >
    <span className="relative z-10 flex items-center gap-1.5 whitespace-nowrap">
      <Icon size={14} className="shrink-0" />
      {label}
    </span>
  </button>
);

// ==========================================
// 2. SHARED FORM LOGIC & UI
// ==========================================

const FeedbackFormCore = ({ isPopup = false, onSuccessfulSubmit }) => {
  const { feedbackTheme } = useSettingsStore();

  const theme = FEEDBACK_THEMES[feedbackTheme] || FEEDBACK_THEMES.classic;

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");
  const [honeypot, setHoneypot] = useState("");

  const submittingRef = useRef(false);
  const successTimerRef = useRef(null);

  const [formData, setFormData] = useState({
    type: "review",
    rating: 1,
    message: "",
    email: "",
  });

  useEffect(() => {
    return () => {
      if (successTimerRef.current) {
        clearTimeout(successTimerRef.current);
      }
    };
  }, []);

  const updateField = (field, value) => {
    if (error) setError("");

    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (submittingRef.current) return;

    const trimmedMessage = formData.message.trim();

    if (!trimmedMessage) return;

    if (trimmedMessage.length < 5) {
      setError("Please provide at least 5 characters of feedback.");
      return;
    }

    submittingRef.current = true;
    setIsSubmitting(true);
    setError("");

    try {
      const response = await fetch("/api/feedback", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...formData,
          message: trimmedMessage,
          pageUrl: typeof window !== "undefined" ? window.location.href : "",
          website: honeypot,
        }),
      });

      const res = await response.json().catch(() => ({}));

      if (response.ok && res?.success) {
        setSuccess(true);

        try {
          localStorage.setItem("feedback_submitted", "true");
        } catch {}

        if (onSuccessfulSubmit) {
          onSuccessfulSubmit();
        }

        successTimerRef.current = setTimeout(() => {
          setSuccess(false);

          setFormData({
            type: "review",
            rating: 1,
            message: "",
            email: "",
          });
        }, 4000);
      } else {
        setError(res?.error || "Failed to send feedback. Please try again.");
      }
    } catch {
      setError("Network error. Please check your connection and try again.");
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  const successContainerClass = isPopup
    ? "flex flex-1 min-h-[150px] flex-col items-center justify-center py-5 text-center"
    : "flex flex-col items-center justify-center py-8 sm:py-10 text-center border border-border rounded-2xl bg-foreground/5";

  const submitBtnClass = isPopup
    ? `${theme.accent} ${theme.accentText} shadow-[0_0_15px_rgba(255,255,255,0.12)]`
    : "bg-primary text-primary-foreground hover:opacity-90";

  return (
    <div className={`flex flex-col ${isPopup ? "min-h-0 flex-1" : "w-full"}`}>
      {/* Form heading */}

      <h3
        className={`shrink-0 text-[11px] sm:text-xs font-mono uppercase tracking-widest mb-3 sm:mb-4 flex items-center gap-2 ${
          isPopup ? theme.text : "text-muted-foreground"
        }`}
      >
        Feedback
      </h3>

      <div
        className={`relative ${isPopup ? "min-h-0 flex-1 flex flex-col" : ""}`}
      >
        <AnimatePresence mode="wait">
          {success ? (
            <motion.div
              key="success"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className={successContainerClass}
            >
              <div className="h-11 w-11 rounded-full bg-primary/20 flex items-center justify-center mb-3">
                <CheckCircle2 size={24} className="text-primary" />
              </div>

              <h3 className="text-xs sm:text-sm font-bold text-foreground uppercase tracking-wider mb-1">
                Transmission Sent
              </h3>

              <p className="text-[11px] sm:text-xs text-muted-foreground">
                Thank you. The developer has received your feedback.
              </p>
            </motion.div>
          ) : (
            <motion.form
              key="form"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onSubmit={handleSubmit}
              className={`
                flex flex-col
                gap-3
                ${isPopup ? "min-h-0" : ""}
              `}
            >
              {/* Category selector */}

              <div className="flex gap-2 sm:gap-2 w-full shrink-0">
                <TypeChip
                  active={formData.type === "review"}
                  onClick={() => updateField("type", "review")}
                  icon={Star}
                  label="Review"
                />

                <TypeChip
                  active={formData.type === "bug"}
                  onClick={() => updateField("type", "bug")}
                  icon={Bug}
                  label="Bug"
                />

                <TypeChip
                  active={formData.type === "feature"}
                  onClick={() => updateField("type", "feature")}
                  icon={Lightbulb}
                  label="Idea"
                />
              </div>

              {/* Dynamic rating */}

              <AnimatePresence initial={false}>
                {formData.type === "review" && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.2 }}
                    className="flex flex-col items-start gap-2 overflow-hidden shrink-0"
                  >
                    <div className="flex gap-1 bg-foreground/5 p-1 rounded-xl border border-border">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          aria-label={`Rate ${star} out of 5 stars`}
                          aria-pressed={formData.rating === star}
                          onClick={() => updateField("rating", star)}
                          className={`
                            flex items-center justify-center
                            w-10 h-10 sm:w-9 sm:h-9
                            rounded-lg transition-colors
                            ${
                              formData.rating >= star
                                ? "text-accent-foreground"
                                : "text-muted-foreground hover:text-foreground"
                            }
                          `}
                        >
                          <Star
                            size={18}
                            className={
                              formData.rating >= star ? "fill-current" : ""
                            }
                          />
                        </button>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Hidden honeypot */}

              <input
                type="text"
                name="website"
                value={honeypot}
                onChange={(e) => setHoneypot(e.target.value)}
                tabIndex={-1}
                autoComplete="off"
                aria-hidden="true"
                className="hidden"
              />

              {/* Main feedback input */}

              <textarea
                required
                minLength={5}
                rows={3}
                placeholder="Describe your issue or feedback..."
                value={formData.message}
                onChange={(e) => updateField("message", e.target.value)}
                className={`
                  w-full
                  min-h-[100px]
                  max-h-[min(28dvh,220px)]
                  bg-foreground/5
                  border border-border
                  rounded-xl
                  p-3
                  text-base sm:text-sm
                  text-foreground
                  placeholder-muted-foreground
                  focus:outline-none
                  focus:border-primary/40
                  focus:bg-foreground/10
                  transition-colors
                  resize-y
                  ${isPopup ? "shrink" : ""}
                `}
              />

              {/* Submission controls */}

              <div
                className={`
                  flex flex-col sm:flex-row gap-2 w-full
                  ${isPopup ? "shrink-0 sticky bottom-0 z-10 pt-1 pb-0" : ""}
                `}
              >
                <input
                  type="email"
                  placeholder="Email (optional)"
                  value={formData.email}
                  onChange={(e) => updateField("email", e.target.value)}
                  className="
                    flex-1 min-w-0 min-h-[44px]
                    bg-foreground/5
                    border border-border
                    rounded-xl
                    px-3 py-2.5
                    text-base sm:text-sm
                    text-foreground
                    placeholder-muted-foreground
                    focus:outline-none
                    focus:border-primary/40
                    focus:bg-foreground/10
                    transition-colors
                  "
                />

                <button
                  type="submit"
                  disabled={isSubmitting || !formData.message.trim()}
                  className={`
                    min-h-[44px]
                    py-2.5 sm:py-0
                    px-6
                    rounded-xl
                    flex items-center justify-center gap-2
                    font-bold text-xs uppercase tracking-widest
                    transition-colors shrink-0
                    ${
                      isSubmitting || !formData.message.trim()
                        ? "bg-foreground/5 text-muted-foreground cursor-not-allowed"
                        : submitBtnClass
                    }
                  `}
                >
                  {isSubmitting ? (
                    <motion.div
                      animate={{ rotate: 360 }}
                      transition={{
                        repeat: Infinity,
                        duration: 1,
                        ease: "linear",
                      }}
                      className="w-4 h-4 border-2 border-current border-t-transparent rounded-full"
                    />
                  ) : (
                    <>
                      <Send size={16} />
                      <span>Send</span>
                    </>
                  )}
                </button>
              </div>

              {/* Error state */}

              <AnimatePresence>
                {error && (
                  <motion.p
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    role="alert"
                    className="
                      text-xs text-red-400
                      bg-red-500/10
                      border border-red-500/20
                      rounded-xl px-3 py-2
                      overflow-hidden
                    "
                  >
                    {error}
                  </motion.p>
                )}
              </AnimatePresence>
            </motion.form>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

// ==========================================
// 3. EXPORT: STATIC COMPONENT
// ==========================================

export function StaticDeveloperFeedback() {
  return (
    <div className="w-full max-w-3xl px-4  sm:px-0">
      <FeedbackFormCore />
    </div>
  );
}

// ==========================================
// 4. EXPORT: POPUP COMPONENT
// ==========================================

export function PopupDeveloperFeedback() {
  const [isVisible, setIsVisible] = useState(false);

  const { showFeedbackPopup, feedbackTheme } = useSettingsStore();

  const theme = FEEDBACK_THEMES[feedbackTheme] || FEEDBACK_THEMES.classic;

  useEffect(() => {
    try {
      const lastDismissed = localStorage.getItem("feedback_dismissed");
      const feedbackSubmitted = localStorage.getItem("feedback_submitted");

      if (feedbackSubmitted) return;

      if (lastDismissed) {
        const oneDayInMs = 72 * 60 * 60 * 1000;

        if (Date.now() - parseInt(lastDismissed, 10) < oneDayInMs) {
          return;
        }
      }
    } catch {
      // Continue if localStorage is unavailable.
    }

    const timer = setTimeout(() => setIsVisible(true), 15000);

    return () => clearTimeout(timer);
  }, []);

  const handleDismiss = () => {
    setIsVisible(false);

    try {
      localStorage.setItem("feedback_dismissed", Date.now().toString());
    } catch {}
  };

  if (!showFeedbackPopup) return null;

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 20 }}
          transition={{
            duration: 0.35,
            ease: [0.16, 1, 0.3, 1],
          }}
          className="
            fixed
            left-3 right-3
            bottom-[max(0.75rem,env(safe-area-inset-bottom))]
            sm:left-auto sm:right-8 sm:bottom-8
            sm:w-[min(420px,calc(100vw-2rem))]
            z-[9999]
            flex flex-col
            max-h-[calc(100dvh-1.5rem-env(safe-area-inset-top)-env(safe-area-inset-bottom))]
            sm:max-h-[calc(100dvh-4rem)]
          "
          role="dialog"
          aria-modal="false"
          aria-label="Feedback form"
        >
          <div
            className={`
              ${theme.bg}
              border-4 ${theme.border}
              rounded-2xl sm:rounded-[2rem]
              p-4 sm:p-6 md:p-7
              flex flex-col
              min-h-0
              overflow-hidden
              shadow-2xl
              transition-colors duration-300
            `}
          >
            {/* Fixed header */}

            <div className="flex items-start justify-between shrink-0 mb-4 sm:mb-5">
              <h2
                className={`
                  text-2xl sm:text-3xl
                  font-black uppercase
                  tracking-tighter leading-none
                  ${theme.text}
                `}
              >
                Feedback
                <br />
                Loop.
              </h2>

              <button
                type="button"
                onClick={handleDismiss}
                aria-label="Dismiss feedback popup"
                className={`
                  w-10 h-10 sm:w-11 sm:h-11
                  flex items-center justify-center
                  shrink-0
                  ${theme.accent}
                  ${theme.accentText}
                  rounded-full
                  hover:opacity-80
                  active:scale-95
                  transition-all
                `}
              >
                <X size={20} />
              </button>
            </div>

            {/* Scrollable content area */}

            <div
              className="
                min-h-0 flex-1
                overflow-y-auto
                overscroll-contain
                scrollbar-thin
                scrollbar-thumb-foreground/10
                scrollbar-track-transparent
              "
            >
              <FeedbackFormCore
                isPopup={true}
                onSuccessfulSubmit={() => {
                  setTimeout(() => {
                    setIsVisible(false);
                  }, 3000);
                }}
              />
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

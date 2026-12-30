"use client";

import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Send, Star, Bug, Lightbulb, CheckCircle2, X } from "lucide-react";
import { submitFeedback } from "../action"; // Adjust path as needed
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
      relative px-2 sm:px-3 py-2.5 sm:py-2 rounded-lg text-[11px] sm:text-xs font-bold uppercase tracking-widest transition-all duration-300 flex items-center gap-1.5 flex-1 justify-center overflow-hidden border min-h-[44px] sm:min-h-0
      ${active ? "border-primary bg-primary text-primary-foreground" : "border-border bg-transparent text-muted-foreground hover:bg-foreground/5"}
    `}
  >
    <span className="relative z-10 flex items-center gap-1.5 whitespace-nowrap">
      <Icon size={14} className="shrink-0" /> {label}
    </span>
  </button>
);

// ==========================================
// 2. SHARED FORM LOGIC & UI (DRY Principle)
// ==========================================
const FeedbackFormCore = ({ isPopup = false, onSuccessfulSubmit }) => {
  const { feedbackTheme } = useSettingsStore();
  const theme = FEEDBACK_THEMES[feedbackTheme] || FEEDBACK_THEMES.classic;

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [formData, setFormData] = useState({
    type: "review",
    rating: 1,
    message: "",
    email: "",
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.message.trim()) return;

    setIsSubmitting(true);
    // Replace with actual API call
    const res = await submitFeedback(formData);
    setIsSubmitting(false);

    if (res.success) {
      setSuccess(true);
      // Save to localStorage so popup never bothers them again
      localStorage.setItem("feedback_submitted", "true");

      if (onSuccessfulSubmit) onSuccessfulSubmit();

      // Reset form after 4 seconds
      setTimeout(() => {
        setSuccess(false);
        setFormData({ type: "review", rating: 1, message: "", email: "" });
      }, 4000);
    }
  };

  // --- Dynamic Styles based on Component Type & Theme ---
  const pulseDotClass = isPopup ? theme.pulse : "bg-primary/20";

  const successContainerClass = isPopup
    ? "flex flex-col items-center justify-center py-8 sm:py-10 text-center"
    : `flex flex-col items-center justify-center py-8 sm:py-10 text-center border border-border rounded-2xl bg-foreground/5`;

  const focusBorderClass = isPopup
    ? `focus:border-primary/40`
    : "focus:border-primary/40";

  const submitBtnClass = isPopup
    ? `${theme.accent} ${theme.accentText} shadow-[0_0_15px_rgba(255,255,255,0.2)]`
    : "bg-primary text-primary-foreground hover:opacity-90";

  return (
    <>
      <h3
        className={`text-[11px] sm:text-xs font-mono uppercase tracking-widest mb-4 sm:mb-6 flex items-center gap-2 ${isPopup ? theme.text : "text-muted-foreground"}`}
      >
        {/* <span
          className={`w-2 h-2 rounded-full animate-pulse ${pulseDotClass}`}
        ></span> */}
        Feedback Loop
      </h3>

      <div className="relative">
        <AnimatePresence mode="wait">
          {success ? (
            <motion.div
              key="success"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className={successContainerClass}
            >
              <div className="h-10 w-10 sm:h-12 sm:w-12 rounded-full bg-primary/20 flex items-center justify-center mb-3 sm:mb-4">
                <CheckCircle2 size={24} className="text-primary" />
              </div>
              <h3 className="text-xs sm:text-sm font-bold text-foreground uppercase tracking-wider mb-1">
                Transmission Sent
              </h3>
              <p className="text-[11px] sm:text-xs text-muted-foreground">
                Thank you. The developer has received your logs.
              </p>
            </motion.div>
          ) : (
            <motion.form
              key="form"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onSubmit={handleSubmit}
              className="flex flex-col gap-3 sm:gap-4"
            >
              {/* Type Selector */}
              <div className="flex gap-1.5 sm:gap-2 w-full">
                <TypeChip
                  active={formData.type === "review"}
                  onClick={() => setFormData({ ...formData, type: "review" })}
                  icon={Star}
                  label="Review"
                />
                <TypeChip
                  active={formData.type === "bug"}
                  onClick={() => setFormData({ ...formData, type: "bug" })}
                  icon={Bug}
                  label="Bug"
                />
                <TypeChip
                  active={formData.type === "feature"}
                  onClick={() => setFormData({ ...formData, type: "feature" })}
                  icon={Lightbulb}
                  label="Idea"
                />
              </div>

              {/* Dynamic Rating */}
              <AnimatePresence>
                {formData.type === "review" && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    className="flex flex-col items-start gap-1 overflow-hidden"
                  >
                    <div className="flex gap-1 bg-foreground/5 p-1 rounded-xl border border-border">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() =>
                            setFormData({ ...formData, rating: star })
                          }
                          // Increased padding for mobile touch targets
                          className={`flex items-center justify-center w-11 h-11 sm:w-auto sm:h-auto sm:p-1.5 rounded-lg transition-all ${formData.rating >= star ? "text-accent-foreground" : "text-muted-foreground hover:text-foreground"}`}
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

              {/* Inputs */}
              <div className="flex flex-col gap-2">
                <textarea
                  required
                  rows={3}
                  placeholder="Describe your issue or feedback..."
                  value={formData.message}
                  onChange={(e) =>
                    setFormData({ ...formData, message: e.target.value })
                  }
                  className={`w-full bg-foreground/5 border border-border rounded-xl p-3 sm:p-3.5 text-base sm:text-sm text-foreground placeholder-muted-foreground focus:outline-none focus:bg-foreground/10 transition-all resize-none ${focusBorderClass}`}
                />
                {/* Changed to flex-col on mobile, flex-row on larger screens */}
                <div className="flex flex-col sm:flex-row gap-2 w-full">
                  <input
                    type="email"
                    placeholder="Email (optional)"
                    value={formData.email}
                    onChange={(e) =>
                      setFormData({ ...formData, email: e.target.value })
                    }
                    className={`flex-1 min-w-0 min-h-[44px] sm:min-h-0 bg-foreground/5 border border-border rounded-xl p-3 text-base sm:text-sm text-foreground placeholder-muted-foreground focus:outline-none focus:bg-foreground/10 transition-all ${focusBorderClass}`}
                  />
                  <button
                    type="submit"
                    disabled={isSubmitting || !formData.message.trim()}
                    className={`
                      min-h-[44px] sm:min-h-0 py-3 sm:py-0 px-6 rounded-xl flex items-center justify-center gap-2 font-bold text-xs uppercase tracking-widest transition-all shrink-0
                      ${isSubmitting || !formData.message.trim() ? "bg-foreground/5 text-muted-foreground cursor-not-allowed" : submitBtnClass}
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
                        className="w-4 h-4 border-2 border-black border-t-transparent rounded-full"
                      />
                    ) : (
                      <>
                        <Send size={16} />
                        <span className="sm:hidden">Send</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </motion.form>
          )}
        </AnimatePresence>
      </div>
    </>
  );
};

// ==========================================
// 3. EXPORT: STATIC COMPONENT (Original Design)
// ==========================================
export function StaticDeveloperFeedback() {
  return (
    <div className="w-full max-w-3xl px-4 sm:px-0">
      <FeedbackFormCore />
    </div>
  );
}

// ==========================================
// 4. EXPORT: POPUP COMPONENT (Floating/Pulsating)
// ==========================================
export function PopupDeveloperFeedback() {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const lastDismissed = localStorage.getItem("feedback_dismissed");
    const feedbackSubmitted = localStorage.getItem("feedback_submitted");

    if (feedbackSubmitted) return;
    if (lastDismissed) {
      const oneDayInMs = 72 * 60 * 60 * 1000;
      if (Date.now() - parseInt(lastDismissed) < oneDayInMs) return;
    }

    const timer = setTimeout(() => setIsVisible(true), 15000);
    return () => clearTimeout(timer);
  }, []);

  const handleDismiss = () => {
    setIsVisible(false);
    localStorage.setItem("feedback_dismissed", Date.now().toString());
  };

  const { showFeedbackPopup, feedbackTheme } = useSettingsStore();
  const theme = FEEDBACK_THEMES[feedbackTheme] || FEEDBACK_THEMES.classic;

  if (!showFeedbackPopup) return null;

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          initial={{ opacity: 0, y: 100 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 20 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] left-3 right-3 sm:left-4 sm:right-8 sm:bottom-8 sm:max-w-md sm:w-11/12 z-[9999]"
        >
          {/* 
            Swiss Style Container: 
            Thick borders, deep corners, solid off-set shadow 
          */}
          <div
            className={`${theme.bg} border-4 ${theme.border} rounded-2xl sm:rounded-[2rem] p-5 sm:p-8 flex flex-col gap-4 sm:gap-6 relative transition-colors duration-500 max-h-[calc(100dvh-2rem)] overflow-y-auto`}
          >
            {/* Header Area */}
            <div className="flex items-start justify-between">
              <h2
                className={`text-2xl sm:text-3xl font-black uppercase tracking-tighter leading-none ${theme.text}`}
              >
                Feedback
                <br />
                Loop.
              </h2>
              <button
                type="button"
                onClick={handleDismiss}
                aria-label="Dismiss feedback popup"
                className={`w-11 h-11 sm:w-10 sm:h-10 flex items-center justify-center shrink-0 ${theme.accent} ${theme.accentText} rounded-full hover:opacity-80 transition-colors`}
              >
                <X size={20} />
              </button>
            </div>

            {/* Passing isPopup={true} to your existing Core logic 
                (The Core logic uses this to style the buttons/layout) */}
            <FeedbackFormCore
              isPopup={true}
              onSuccessfulSubmit={() => {
                setTimeout(() => setIsVisible(false), 3000);
              }}
            />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

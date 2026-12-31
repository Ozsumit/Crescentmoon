import {
  Home,
  Film,
  Tv,
  Heart,
  Search,
  Sparkles,
  Compass,
  Flame,
  Star,
  Clock,
  Users,
  Info,
  Mail,
  Shield,
  FileText,
  Cookie,
  Briefcase,
  Newspaper,
  Globe,
  ExternalLink,
  Link2,
  Bookmark,
  HelpCircle,
  MessageSquare,
  Download,
  Smartphone,
  Tv2,
  PlayCircle,
  Settings,
  Github,
  Instagram,
  Facebook,
  Youtube,
  Twitter,
  Send,
  MessageCircle,
  Share2,
  Code2,
  BookOpen,
} from "lucide-react";

export const CMS_ICON_MAP = {
  Home,
  Film,
  Tv,
  Tv2,
  Heart,
  Search,
  Sparkles,
  Compass,
  Flame,
  Star,
  Clock,
  Users,
  Info,
  Mail,
  Shield,
  FileText,
  Cookie,
  Briefcase,
  Newspaper,
  Globe,
  ExternalLink,
  Link2,
  Bookmark,
  HelpCircle,
  MessageSquare,
  Download,
  Smartphone,
  PlayCircle,
  Settings,
  Github,
  Instagram,
  Facebook,
  Youtube,
  Twitter,
  Send,
  MessageCircle,
  Share2,
  Code2,
  BookOpen,
};

export const CMS_ICON_OPTIONS = Object.keys(CMS_ICON_MAP).sort();

export function getCmsIcon(name, fallback = Link2) {
  if (!name || typeof name !== "string") return fallback;
  return CMS_ICON_MAP[name] || fallback;
}

export const SOCIAL_PLATFORMS = [
  { id: "discord", label: "Discord", defaultIcon: "MessageCircle", placeholder: "https://discord.gg/..." },
  { id: "instagram", label: "Instagram", defaultIcon: "Instagram", placeholder: "https://instagram.com/..." },
  { id: "x", label: "X / Twitter", defaultIcon: "Twitter", placeholder: "https://x.com/..." },
  { id: "facebook", label: "Facebook", defaultIcon: "Facebook", placeholder: "https://facebook.com/..." },
  { id: "youtube", label: "YouTube", defaultIcon: "Youtube", placeholder: "https://youtube.com/@..." },
  { id: "tiktok", label: "TikTok", defaultIcon: "PlayCircle", placeholder: "https://tiktok.com/@..." },
  { id: "github", label: "GitHub", defaultIcon: "Github", placeholder: "https://github.com/..." },
  { id: "reddit", label: "Reddit", defaultIcon: "MessageSquare", placeholder: "https://reddit.com/r/..." },
  { id: "telegram", label: "Telegram", defaultIcon: "Send", placeholder: "https://t.me/..." },
  { id: "whatsapp", label: "WhatsApp", defaultIcon: "MessageCircle", placeholder: "https://wa.me/..." },
  { id: "email", label: "Email", defaultIcon: "Mail", placeholder: "mailto:hello@example.com" },
  { id: "custom", label: "Custom Platform", defaultIcon: "Globe", placeholder: "https://..." },
];

export const LINK_CATEGORIES = [
  { id: "social", label: "Social Media" },
  { id: "header", label: "Header Navigation" },
  { id: "footer", label: "Footer Navigation" },
  { id: "community", label: "Community" },
  { id: "contact", label: "Contact" },
  { id: "legal", label: "Legal Pages" },
  { id: "support", label: "Support" },
  { id: "external", label: "External Resources" },
  { id: "custom", label: "Custom" },
];

export const LINK_PLACEMENTS = [
  { id: "header", label: "Header" },
  { id: "footer", label: "Footer" },
  { id: "footer_bottom", label: "Footer Bottom" },
  { id: "mobile_menu", label: "Mobile Menu" },
  { id: "contact", label: "Contact Page" },
  { id: "team", label: "Team Section" },
  { id: "global", label: "Everywhere / Global" },
];

export const RADIUS_PRESETS = {
  sharp: { label: "Sharp", value: "0.375rem" },
  compact: { label: "Compact", value: "0.75rem" },
  default: { label: "Default", value: "1.5rem" },
  soft: { label: "Soft", value: "1.75rem" },
};

export const SPACING_PRESETS = {
  compact: { label: "Compact", sectionPy: "py-5 sm:py-6" },
  default: { label: "Default", sectionPy: "py-8 sm:py-10" },
  spacious: { label: "Spacious", sectionPy: "py-12 sm:py-16" },
};

export function isSafeLinkUrl(url) {
  const s = String(url || "").trim();
  if (!s) return false;
  if (s.startsWith("/") || s.startsWith("#")) return true;
  if (/^(https?:|mailto:|tel:)/i.test(s)) return true;
  return false;
}

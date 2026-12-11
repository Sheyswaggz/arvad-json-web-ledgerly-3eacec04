// Generated from the icon table and the system's icon family; do not edit.
import { createElement, type ComponentType } from "react";
import { Accessibility as G_Accessibility, ArrowDown as G_ArrowDown, ArrowLeft as G_ArrowLeft, ArrowRight as G_ArrowRight, ArrowUp as G_ArrowUp, ArrowUpDown as G_ArrowUpDown, ArrowUpRight as G_ArrowUpRight, Award as G_Award, BadgeCheck as G_BadgeCheck, Bell as G_Bell, BookOpen as G_BookOpen, Bookmark as G_Bookmark, Briefcase as G_Briefcase, Building as G_Building, Calendar as G_Calendar, Camera as G_Camera, Captions as G_Captions, ChartColumn as G_ChartColumn, ChartLine as G_ChartLine, Check as G_Check, ChevronDown as G_ChevronDown, ChevronLeft as G_ChevronLeft, ChevronRight as G_ChevronRight, ChevronUp as G_ChevronUp, ChevronsLeft as G_ChevronsLeft, ChevronsRight as G_ChevronsRight, CircleCheck as G_CircleCheck, CircleExclamationPoint as G_CircleExclamationPoint, CirclePlus as G_CirclePlus, CircleQuestionMark as G_CircleQuestionMark, CircleX as G_CircleX, Clock as G_Clock, Cloud as G_Cloud, Code as G_Code, Command as G_Command, Compass as G_Compass, Copy as G_Copy, CreditCard as G_CreditCard, Download as G_Download, Ellipsis as G_Ellipsis, EllipsisVertical as G_EllipsisVertical, ExternalLink as G_ExternalLink, Eye as G_Eye, EyeOff as G_EyeOff, FaceSlightlySmiling as G_FaceSlightlySmiling, File as G_File, FileText as G_FileText, Flag as G_Flag, Flame as G_Flame, Folder as G_Folder, Funnel as G_Funnel, Gift as G_Gift, Globe as G_Globe, GraduationCap as G_GraduationCap, GripVertical as G_GripVertical, Heading2 as G_Heading2, Heading3 as G_Heading3, Headphones as G_Headphones, Heart as G_Heart, House as G_House, Image as G_Image, Inbox as G_Inbox, Info as G_Info, Italic as G_Italic, Key as G_Key, Languages as G_Languages, LayoutDashboard as G_LayoutDashboard, LayoutGrid as G_LayoutGrid, LetterB as G_LetterB, Lightbulb as G_Lightbulb, Link as G_Link, List as G_List, ListChecks as G_ListChecks, ListIndentDecrease as G_ListIndentDecrease, ListIndentIncrease as G_ListIndentIncrease, ListOrdered as G_ListOrdered, LoaderCircle as G_LoaderCircle, Lock as G_Lock, LockOpen as G_LockOpen, LogIn as G_LogIn, LogOut as G_LogOut, Mail as G_Mail, MapPin as G_MapPin, Maximize2 as G_Maximize2, Menu as G_Menu, MessageSquare as G_MessageSquare, Mic as G_Mic, Minimize2 as G_Minimize2, Minus as G_Minus, Monitor as G_Monitor, Moon as G_Moon, PanelLeft as G_PanelLeft, Paperclip as G_Paperclip, Pause as G_Pause, Pencil as G_Pencil, Percent as G_Percent, Phone as G_Phone, Pin as G_Pin, Play as G_Play, Plus as G_Plus, Printer as G_Printer, Quote as G_Quote, Receipt as G_Receipt, Redo2 as G_Redo2, RefreshCw as G_RefreshCw, Rocket as G_Rocket, RotateCcwClock as G_RotateCcwClock, Save as G_Save, Search as G_Search, Send as G_Send, Settings as G_Settings, Share2 as G_Share2, Shield as G_Shield, ShieldCheck as G_ShieldCheck, ShoppingBag as G_ShoppingBag, ShoppingCart as G_ShoppingCart, SkipBack as G_SkipBack, SkipForward as G_SkipForward, SlidersHorizontal as G_SlidersHorizontal, Smartphone as G_Smartphone, Sparkles as G_Sparkles, Star as G_Star, Strikethrough as G_Strikethrough, Sun as G_Sun, Tag as G_Tag, Target as G_Target, Terminal as G_Terminal, ThumbsDown as G_ThumbsDown, ThumbsUp as G_ThumbsUp, Timer as G_Timer, Trash as G_Trash, TrendingUp as G_TrendingUp, TriangleExclamationPoint as G_TriangleExclamationPoint, Trophy as G_Trophy, Undo2 as G_Undo2, Upload as G_Upload, User as G_User, UserPlus as G_UserPlus, Users as G_Users, Video as G_Video, Volume2 as G_Volume2, VolumeX as G_VolumeX, Wallet as G_Wallet, WifiOff as G_WifiOff, X as G_X, Zap as G_Zap, ZoomIn as G_ZoomIn, ZoomOut as G_ZoomOut } from "lucide-react";

export interface IconProps {
  /** When set, the icon is announced with this name; otherwise it is decorative. */
  title?: string;
  className?: string;
}

type Glyph = ComponentType<Record<string, unknown>>;
function icon(Glyph: Glyph, id: string, flip: boolean) {
  function Icon({ title, className }: IconProps) {
    return createElement(Glyph, {
      size: "100%", strokeWidth: 1.75,
      className: className ? `ds-icon ${className}` : "ds-icon",
      "data-icon": id,
      "data-flip": flip ? "" : undefined,
      "aria-hidden": title ? undefined : true,
      role: title ? "img" : undefined,
      "aria-label": title,
      focusable: false,
    });
  }
  Icon.displayName = `Icon(${id})`;
  return Icon;
}

export const SearchIcon = /*#__PURE__*/ icon(G_Search as unknown as Glyph, "search", false);
export const MenuIcon = /*#__PURE__*/ icon(G_Menu as unknown as Glyph, "menu", false);
export const CloseIcon = /*#__PURE__*/ icon(G_X as unknown as Glyph, "close", false);
export const ChevronLeftIcon = /*#__PURE__*/ icon(G_ChevronLeft as unknown as Glyph, "chevron-left", true);
export const ChevronRightIcon = /*#__PURE__*/ icon(G_ChevronRight as unknown as Glyph, "chevron-right", true);
export const ChevronUpIcon = /*#__PURE__*/ icon(G_ChevronUp as unknown as Glyph, "chevron-up", false);
export const ChevronDownIcon = /*#__PURE__*/ icon(G_ChevronDown as unknown as Glyph, "chevron-down", false);
export const ChevronsLeftIcon = /*#__PURE__*/ icon(G_ChevronsLeft as unknown as Glyph, "chevrons-left", true);
export const ChevronsRightIcon = /*#__PURE__*/ icon(G_ChevronsRight as unknown as Glyph, "chevrons-right", true);
export const ArrowLeftIcon = /*#__PURE__*/ icon(G_ArrowLeft as unknown as Glyph, "arrow-left", true);
export const ArrowRightIcon = /*#__PURE__*/ icon(G_ArrowRight as unknown as Glyph, "arrow-right", true);
export const ArrowUpIcon = /*#__PURE__*/ icon(G_ArrowUp as unknown as Glyph, "arrow-up", false);
export const ArrowDownIcon = /*#__PURE__*/ icon(G_ArrowDown as unknown as Glyph, "arrow-down", false);
export const ArrowUpRightIcon = /*#__PURE__*/ icon(G_ArrowUpRight as unknown as Glyph, "arrow-up-right", true);
export const ExternalLinkIcon = /*#__PURE__*/ icon(G_ExternalLink as unknown as Glyph, "external-link", false);
export const LinkIcon = /*#__PURE__*/ icon(G_Link as unknown as Glyph, "link", false);
export const CheckIcon = /*#__PURE__*/ icon(G_Check as unknown as Glyph, "check", false);
export const CheckCircleIcon = /*#__PURE__*/ icon(G_CircleCheck as unknown as Glyph, "check-circle", false);
export const ErrorCircleIcon = /*#__PURE__*/ icon(G_CircleExclamationPoint as unknown as Glyph, "error-circle", false);
export const WarningIcon = /*#__PURE__*/ icon(G_TriangleExclamationPoint as unknown as Glyph, "warning", false);
export const InfoIcon = /*#__PURE__*/ icon(G_Info as unknown as Glyph, "info", false);
export const HelpIcon = /*#__PURE__*/ icon(G_CircleQuestionMark as unknown as Glyph, "help", false);
export const XCircleIcon = /*#__PURE__*/ icon(G_CircleX as unknown as Glyph, "x-circle", false);
export const PlusIcon = /*#__PURE__*/ icon(G_Plus as unknown as Glyph, "plus", false);
export const PlusCircleIcon = /*#__PURE__*/ icon(G_CirclePlus as unknown as Glyph, "plus-circle", false);
export const MinusIcon = /*#__PURE__*/ icon(G_Minus as unknown as Glyph, "minus", false);
export const EditIcon = /*#__PURE__*/ icon(G_Pencil as unknown as Glyph, "edit", false);
export const TrashIcon = /*#__PURE__*/ icon(G_Trash as unknown as Glyph, "trash", false);
export const CopyIcon = /*#__PURE__*/ icon(G_Copy as unknown as Glyph, "copy", false);
export const ShareIcon = /*#__PURE__*/ icon(G_Share2 as unknown as Glyph, "share", false);
export const DownloadIcon = /*#__PURE__*/ icon(G_Download as unknown as Glyph, "download", false);
export const UploadIcon = /*#__PURE__*/ icon(G_Upload as unknown as Glyph, "upload", false);
export const FilterIcon = /*#__PURE__*/ icon(G_Funnel as unknown as Glyph, "filter", false);
export const SortIcon = /*#__PURE__*/ icon(G_ArrowUpDown as unknown as Glyph, "sort", false);
export const SlidersIcon = /*#__PURE__*/ icon(G_SlidersHorizontal as unknown as Glyph, "sliders", false);
export const MoreHorizontalIcon = /*#__PURE__*/ icon(G_Ellipsis as unknown as Glyph, "more-horizontal", false);
export const MoreVerticalIcon = /*#__PURE__*/ icon(G_EllipsisVertical as unknown as Glyph, "more-vertical", false);
export const DragHandleIcon = /*#__PURE__*/ icon(G_GripVertical as unknown as Glyph, "drag-handle", false);
export const SettingsIcon = /*#__PURE__*/ icon(G_Settings as unknown as Glyph, "settings", false);
export const UserIcon = /*#__PURE__*/ icon(G_User as unknown as Glyph, "user", false);
export const UserPlusIcon = /*#__PURE__*/ icon(G_UserPlus as unknown as Glyph, "user-plus", false);
export const UsersIcon = /*#__PURE__*/ icon(G_Users as unknown as Glyph, "users", false);
export const BellIcon = /*#__PURE__*/ icon(G_Bell as unknown as Glyph, "bell", false);
export const HeartIcon = /*#__PURE__*/ icon(G_Heart as unknown as Glyph, "heart", false);
export const StarIcon = /*#__PURE__*/ icon(G_Star as unknown as Glyph, "star", false);
export const BookmarkIcon = /*#__PURE__*/ icon(G_Bookmark as unknown as Glyph, "bookmark", false);
export const CalendarIcon = /*#__PURE__*/ icon(G_Calendar as unknown as Glyph, "calendar", false);
export const ClockIcon = /*#__PURE__*/ icon(G_Clock as unknown as Glyph, "clock", false);
export const HistoryIcon = /*#__PURE__*/ icon(G_RotateCcwClock as unknown as Glyph, "history", false);
export const TimerIcon = /*#__PURE__*/ icon(G_Timer as unknown as Glyph, "timer", false);
export const HomeIcon = /*#__PURE__*/ icon(G_House as unknown as Glyph, "home", false);
export const GridIcon = /*#__PURE__*/ icon(G_LayoutGrid as unknown as Glyph, "grid", false);
export const ListIcon = /*#__PURE__*/ icon(G_List as unknown as Glyph, "list", true);
export const ListChecksIcon = /*#__PURE__*/ icon(G_ListChecks as unknown as Glyph, "list-checks", true);
export const IndentIcon = /*#__PURE__*/ icon(G_ListIndentIncrease as unknown as Glyph, "indent", true);
export const OutdentIcon = /*#__PURE__*/ icon(G_ListIndentDecrease as unknown as Glyph, "outdent", true);
export const TextBoldIcon = /*#__PURE__*/ icon(G_LetterB as unknown as Glyph, "text-bold", false);
export const TextItalicIcon = /*#__PURE__*/ icon(G_Italic as unknown as Glyph, "text-italic", false);
export const TextStrikethroughIcon = /*#__PURE__*/ icon(G_Strikethrough as unknown as Glyph, "text-strikethrough", false);
export const Heading2Icon = /*#__PURE__*/ icon(G_Heading2 as unknown as Glyph, "heading-2", false);
export const Heading3Icon = /*#__PURE__*/ icon(G_Heading3 as unknown as Glyph, "heading-3", false);
export const ListOrderedIcon = /*#__PURE__*/ icon(G_ListOrdered as unknown as Glyph, "list-ordered", true);
export const MailIcon = /*#__PURE__*/ icon(G_Mail as unknown as Glyph, "mail", false);
export const MessageIcon = /*#__PURE__*/ icon(G_MessageSquare as unknown as Glyph, "message", false);
export const PhoneIcon = /*#__PURE__*/ icon(G_Phone as unknown as Glyph, "phone", false);
export const MapPinIcon = /*#__PURE__*/ icon(G_MapPin as unknown as Glyph, "map-pin", false);
export const GlobeIcon = /*#__PURE__*/ icon(G_Globe as unknown as Glyph, "globe", false);
export const LanguagesIcon = /*#__PURE__*/ icon(G_Languages as unknown as Glyph, "languages", false);
export const SunIcon = /*#__PURE__*/ icon(G_Sun as unknown as Glyph, "sun", false);
export const MoonIcon = /*#__PURE__*/ icon(G_Moon as unknown as Glyph, "moon", false);
export const MonitorIcon = /*#__PURE__*/ icon(G_Monitor as unknown as Glyph, "monitor", false);
export const SmartphoneIcon = /*#__PURE__*/ icon(G_Smartphone as unknown as Glyph, "smartphone", false);
export const EyeIcon = /*#__PURE__*/ icon(G_Eye as unknown as Glyph, "eye", false);
export const EyeOffIcon = /*#__PURE__*/ icon(G_EyeOff as unknown as Glyph, "eye-off", false);
export const LockIcon = /*#__PURE__*/ icon(G_Lock as unknown as Glyph, "lock", false);
export const UnlockIcon = /*#__PURE__*/ icon(G_LockOpen as unknown as Glyph, "unlock", false);
export const KeyIcon = /*#__PURE__*/ icon(G_Key as unknown as Glyph, "key", false);
export const ShieldIcon = /*#__PURE__*/ icon(G_Shield as unknown as Glyph, "shield", false);
export const ShieldCheckIcon = /*#__PURE__*/ icon(G_ShieldCheck as unknown as Glyph, "shield-check", false);
export const LogInIcon = /*#__PURE__*/ icon(G_LogIn as unknown as Glyph, "log-in", true);
export const LogOutIcon = /*#__PURE__*/ icon(G_LogOut as unknown as Glyph, "log-out", true);
export const CartIcon = /*#__PURE__*/ icon(G_ShoppingCart as unknown as Glyph, "cart", true);
export const BagIcon = /*#__PURE__*/ icon(G_ShoppingBag as unknown as Glyph, "bag", false);
export const CreditCardIcon = /*#__PURE__*/ icon(G_CreditCard as unknown as Glyph, "credit-card", false);
export const WalletIcon = /*#__PURE__*/ icon(G_Wallet as unknown as Glyph, "wallet", false);
export const ReceiptIcon = /*#__PURE__*/ icon(G_Receipt as unknown as Glyph, "receipt", false);
export const PercentIcon = /*#__PURE__*/ icon(G_Percent as unknown as Glyph, "percent", false);
export const FileIcon = /*#__PURE__*/ icon(G_File as unknown as Glyph, "file", false);
export const FileTextIcon = /*#__PURE__*/ icon(G_FileText as unknown as Glyph, "file-text", false);
export const FolderIcon = /*#__PURE__*/ icon(G_Folder as unknown as Glyph, "folder", false);
export const PaperclipIcon = /*#__PURE__*/ icon(G_Paperclip as unknown as Glyph, "paperclip", false);
export const ImageIcon = /*#__PURE__*/ icon(G_Image as unknown as Glyph, "image", false);
export const CameraIcon = /*#__PURE__*/ icon(G_Camera as unknown as Glyph, "camera", false);
export const VideoIcon = /*#__PURE__*/ icon(G_Video as unknown as Glyph, "video", false);
export const MicIcon = /*#__PURE__*/ icon(G_Mic as unknown as Glyph, "mic", false);
export const HeadphonesIcon = /*#__PURE__*/ icon(G_Headphones as unknown as Glyph, "headphones", false);
export const PlayIcon = /*#__PURE__*/ icon(G_Play as unknown as Glyph, "play", false);
export const PauseIcon = /*#__PURE__*/ icon(G_Pause as unknown as Glyph, "pause", false);
export const SkipBackIcon = /*#__PURE__*/ icon(G_SkipBack as unknown as Glyph, "skip-back", false);
export const SkipForwardIcon = /*#__PURE__*/ icon(G_SkipForward as unknown as Glyph, "skip-forward", false);
export const VolumeIcon = /*#__PURE__*/ icon(G_Volume2 as unknown as Glyph, "volume", false);
export const VolumeOffIcon = /*#__PURE__*/ icon(G_VolumeX as unknown as Glyph, "volume-off", false);
export const CaptionsIcon = /*#__PURE__*/ icon(G_Captions as unknown as Glyph, "captions", false);
export const MaximizeIcon = /*#__PURE__*/ icon(G_Maximize2 as unknown as Glyph, "maximize", false);
export const MinimizeIcon = /*#__PURE__*/ icon(G_Minimize2 as unknown as Glyph, "minimize", false);
export const ZoomInIcon = /*#__PURE__*/ icon(G_ZoomIn as unknown as Glyph, "zoom-in", false);
export const ZoomOutIcon = /*#__PURE__*/ icon(G_ZoomOut as unknown as Glyph, "zoom-out", false);
export const RefreshIcon = /*#__PURE__*/ icon(G_RefreshCw as unknown as Glyph, "refresh", false);
export const LoaderIcon = /*#__PURE__*/ icon(G_LoaderCircle as unknown as Glyph, "loader", false);
export const UndoIcon = /*#__PURE__*/ icon(G_Undo2 as unknown as Glyph, "undo", true);
export const RedoIcon = /*#__PURE__*/ icon(G_Redo2 as unknown as Glyph, "redo", true);
export const SendIcon = /*#__PURE__*/ icon(G_Send as unknown as Glyph, "send", true);
export const SaveIcon = /*#__PURE__*/ icon(G_Save as unknown as Glyph, "save", false);
export const PrinterIcon = /*#__PURE__*/ icon(G_Printer as unknown as Glyph, "printer", false);
export const AwardIcon = /*#__PURE__*/ icon(G_Award as unknown as Glyph, "award", false);
export const BadgeCheckIcon = /*#__PURE__*/ icon(G_BadgeCheck as unknown as Glyph, "badge-check", false);
export const BookIcon = /*#__PURE__*/ icon(G_BookOpen as unknown as Glyph, "book", false);
export const GraduationCapIcon = /*#__PURE__*/ icon(G_GraduationCap as unknown as Glyph, "graduation-cap", false);
export const BriefcaseIcon = /*#__PURE__*/ icon(G_Briefcase as unknown as Glyph, "briefcase", false);
export const BuildingIcon = /*#__PURE__*/ icon(G_Building as unknown as Glyph, "building", false);
export const ChartBarIcon = /*#__PURE__*/ icon(G_ChartColumn as unknown as Glyph, "chart-bar", false);
export const ChartLineIcon = /*#__PURE__*/ icon(G_ChartLine as unknown as Glyph, "chart-line", false);
export const TrendingUpIcon = /*#__PURE__*/ icon(G_TrendingUp as unknown as Glyph, "trending-up", false);
export const SparklesIcon = /*#__PURE__*/ icon(G_Sparkles as unknown as Glyph, "sparkles", false);
export const ZapIcon = /*#__PURE__*/ icon(G_Zap as unknown as Glyph, "zap", false);
export const FlameIcon = /*#__PURE__*/ icon(G_Flame as unknown as Glyph, "flame", false);
export const RocketIcon = /*#__PURE__*/ icon(G_Rocket as unknown as Glyph, "rocket", false);
export const WifiOffIcon = /*#__PURE__*/ icon(G_WifiOff as unknown as Glyph, "wifi-off", false);
export const CloudIcon = /*#__PURE__*/ icon(G_Cloud as unknown as Glyph, "cloud", false);
export const FlagIcon = /*#__PURE__*/ icon(G_Flag as unknown as Glyph, "flag", false);
export const TagIcon = /*#__PURE__*/ icon(G_Tag as unknown as Glyph, "tag", false);
export const PinIcon = /*#__PURE__*/ icon(G_Pin as unknown as Glyph, "pin", false);
export const GiftIcon = /*#__PURE__*/ icon(G_Gift as unknown as Glyph, "gift", false);
export const ThumbsUpIcon = /*#__PURE__*/ icon(G_ThumbsUp as unknown as Glyph, "thumbs-up", false);
export const ThumbsDownIcon = /*#__PURE__*/ icon(G_ThumbsDown as unknown as Glyph, "thumbs-down", false);
export const SmileIcon = /*#__PURE__*/ icon(G_FaceSlightlySmiling as unknown as Glyph, "smile", false);
export const QuoteIcon = /*#__PURE__*/ icon(G_Quote as unknown as Glyph, "quote", true);
export const CommandIcon = /*#__PURE__*/ icon(G_Command as unknown as Glyph, "command", false);
export const CodeIcon = /*#__PURE__*/ icon(G_Code as unknown as Glyph, "code", false);
export const TerminalIcon = /*#__PURE__*/ icon(G_Terminal as unknown as Glyph, "terminal", false);
export const LayoutSidebarIcon = /*#__PURE__*/ icon(G_PanelLeft as unknown as Glyph, "layout-sidebar", true);
export const DashboardIcon = /*#__PURE__*/ icon(G_LayoutDashboard as unknown as Glyph, "dashboard", false);
export const InboxIcon = /*#__PURE__*/ icon(G_Inbox as unknown as Glyph, "inbox", false);
export const CompassIcon = /*#__PURE__*/ icon(G_Compass as unknown as Glyph, "compass", false);
export const TrophyIcon = /*#__PURE__*/ icon(G_Trophy as unknown as Glyph, "trophy", false);
export const TargetIcon = /*#__PURE__*/ icon(G_Target as unknown as Glyph, "target", false);
export const LightbulbIcon = /*#__PURE__*/ icon(G_Lightbulb as unknown as Glyph, "lightbulb", false);
export const AccessibilityIcon = /*#__PURE__*/ icon(G_Accessibility as unknown as Glyph, "accessibility", false);

export type IconId = "search" | "menu" | "close" | "chevron-left" | "chevron-right" | "chevron-up" | "chevron-down" | "chevrons-left" | "chevrons-right" | "arrow-left" | "arrow-right" | "arrow-up" | "arrow-down" | "arrow-up-right" | "external-link" | "link" | "check" | "check-circle" | "error-circle" | "warning" | "info" | "help" | "x-circle" | "plus" | "plus-circle" | "minus" | "edit" | "trash" | "copy" | "share" | "download" | "upload" | "filter" | "sort" | "sliders" | "more-horizontal" | "more-vertical" | "drag-handle" | "settings" | "user" | "user-plus" | "users" | "bell" | "heart" | "star" | "bookmark" | "calendar" | "clock" | "history" | "timer" | "home" | "grid" | "list" | "list-checks" | "indent" | "outdent" | "text-bold" | "text-italic" | "text-strikethrough" | "heading-2" | "heading-3" | "list-ordered" | "mail" | "message" | "phone" | "map-pin" | "globe" | "languages" | "sun" | "moon" | "monitor" | "smartphone" | "eye" | "eye-off" | "lock" | "unlock" | "key" | "shield" | "shield-check" | "log-in" | "log-out" | "cart" | "bag" | "credit-card" | "wallet" | "receipt" | "percent" | "file" | "file-text" | "folder" | "paperclip" | "image" | "camera" | "video" | "mic" | "headphones" | "play" | "pause" | "skip-back" | "skip-forward" | "volume" | "volume-off" | "captions" | "maximize" | "minimize" | "zoom-in" | "zoom-out" | "refresh" | "loader" | "undo" | "redo" | "send" | "save" | "printer" | "award" | "badge-check" | "book" | "graduation-cap" | "briefcase" | "building" | "chart-bar" | "chart-line" | "trending-up" | "sparkles" | "zap" | "flame" | "rocket" | "wifi-off" | "cloud" | "flag" | "tag" | "pin" | "gift" | "thumbs-up" | "thumbs-down" | "smile" | "quote" | "command" | "code" | "terminal" | "layout-sidebar" | "dashboard" | "inbox" | "compass" | "trophy" | "target" | "lightbulb" | "accessibility";

import {
  ArrowDownLeft, ArrowLeft, ArrowLeftRight, ArrowUpRight, Award, Baby, BadgePercent, Banknote, Bike, BookOpen, Briefcase, Bus, Calendar, Car, Check,
  ChevronDown, ChevronLeft, ChevronRight, ChevronUp, CircleDashed, CloudUpload, Coffee, Coins, Cookie, CreditCard, Delete, Dog, Droplets, Dumbbell, Eye, EyeOff, FileDown, FileUp,
  LogOut, UserRound, Film, Fingerprint, Flame, Fuel, Gamepad2, Gift, GraduationCap, GripVertical, HandCoins, HandHeart, HeartPulse, House, Landmark, Laptop, Lock, Music, NotebookText,
  Package, PartyPopper, Pencil, PiggyBank, Pill, Plane, Plus, Printer, Scissors, Search, Settings, Shirt, ShoppingBag, ShoppingBasket, SlidersHorizontal, Smartphone, Sofa, Sprout,
  Stethoscope, Store, Table2, Tag, Trash2, Train, Tv, Users, Utensils, Wallet, Wifi, Wrench, X, Zap, ChartNoAxesColumn, Shapes, Info, TriangleAlert,
  type LucideIcon,
} from 'lucide-react-native';

/** Keys saved in the database for categories and wallets. Never rename one: only add. */
export const ITEM_ICONS = {
  bus: Bus, car: Car, train: Train, bike: Bike, fuel: Fuel, plane: Plane,
  utensils: Utensils, coffee: Coffee, cookie: Cookie, basket: ShoppingBasket, bag: ShoppingBag, shirt: Shirt,
  school: GraduationCap, book: BookOpen, printer: Printer, laptop: Laptop, phone: Smartphone, wifi: Wifi,
  home: House, bolt: Zap, water: Droplets, gas: Flame, sofa: Sofa, tools: Wrench,
  health: HeartPulse, doctor: Stethoscope, pill: Pill, gym: Dumbbell, scissors: Scissors, baby: Baby,
  film: Film, music: Music, game: Gamepad2, tv: Tv, party: PartyPopper, pet: Dog,
  gift: Gift, charity: HandHeart, hand_coins: HandCoins, coins: Coins, banknote: Banknote, piggy: PiggyBank,
  briefcase: Briefcase, store: Store, package: Package, users: Users, award: Award, percent: BadgePercent,
  landmark: Landmark, card: CreditCard, wallet: Wallet, garden: Sprout, tag: Tag,
} satisfies Record<string, LucideIcon>;

const UI_ICONS = {
  add: Plus, back: ArrowLeft, close: X, check: Check, search: Search, filter: SlidersHorizontal, settings: Settings, edit: Pencil, trash: Trash2, backspace: Delete,
  up: ChevronUp, down: ChevronDown, left: ChevronLeft, right: ChevronRight, grip: GripVertical, calendar: Calendar, note: NotebookText, eye: Eye, eye_off: EyeOff,
  transfer: ArrowLeftRight, out: ArrowUpRight, in: ArrowDownLeft, chart: ChartNoAxesColumn, activity: NotebookText, lock: Lock, fingerprint: Fingerprint,
  user: UserRound, sign_out: LogOut, cloud: CloudUpload, file_out: FileUp, file_in: FileDown, table: Table2, shapes: Shapes, uncategorized: CircleDashed, info: Info, alert: TriangleAlert,
} satisfies Record<string, LucideIcon>;

const ALL: Record<string, LucideIcon> = { ...ITEM_ICONS, ...UI_ICONS };

export type IconName = keyof typeof ITEM_ICONS | keyof typeof UI_ICONS;

export function Icon({ name, size = 22, color, strokeWidth = 2 }: { name: IconName | (string & {}); size?: number; color: string; strokeWidth?: number }) {
  const Glyph = ALL[name] ?? Tag;
  return <Glyph size={size} color={color} strokeWidth={strokeWidth} />;
}

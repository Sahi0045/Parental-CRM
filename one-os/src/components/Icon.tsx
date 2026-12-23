// App icons — Phosphor icon set (MIT). Every screen asks for icons by short name, so the set can be swapped here.
// Weights: regular by default, "duotone" for tiles and list rows, "fill" for the active tab, "bold" for emphasis.
import {
  AirplaneTilt, ArrowUpRight, Bank, Bell, BookOpenText, Briefcase, CalendarBlank, Camera, CaretDown, CaretLeft, CaretRight,
  ChatCircleText, Check, CheckSquare, Clock, CurrencyInr, Export, FileText, Fingerprint, Folder, ForkKnife, GraduationCap, House,
  Lightning, LinkSimple, LockSimple, MagnifyingGlass, MapPin, Megaphone, Microphone, PaperPlaneRight, Phone, Plus, Scan,
  ShieldCheck, SignOut, SlidersHorizontal, Sparkle, SquaresFour, SunDim, Target, Tray, TrendUp, Truck, User, UsersThree,
  Wallet, WarningCircle, X, Globe, Question, Info, QrCode, PencilSimple, DeviceMobile, Watch, Moon, Trash, Key, Eye, Laptop, Palette, ShareNetwork, ClockCounterClockwise, DownloadSimple, type Icon as PhIcon, type IconWeight,
} from '@phosphor-icons/react'

const MAP: Record<string, PhIcon> = {
  arrow: ArrowUpRight, back: CaretLeft, down: CaretDown, chevr: CaretRight, search: MagnifyingGlass, sliders: SlidersHorizontal,
  cal: CalendarBlank, plus: Plus, phone: Phone, msg: ChatCircleText, bell: Bell, grid: SquaresFour, users: UsersThree, user: User,
  file: FileText, rupee: CurrencyInr, camera: Camera, academy: GraduationCap, mega: Megaphone, check: Check, share: Export,
  sparkle: Sparkle, shield: ShieldCheck, lock: LockSimple, finger: Fingerprint, mic: Microphone, zap: Lightning, truck: Truck,
  utensils: ForkKnife, wallet: Wallet, brief: Briefcase, plane: AirplaneTilt, scan: Scan, home: House, link: LinkSimple,
  inbox: Tray, target: Target, folder: Folder, bank: Bank, clock: Clock, trend: TrendUp, alert: WarningCircle, book: BookOpenText,
  checksq: CheckSquare, pin: MapPin, x: X, send: PaperPlaneRight, logout: SignOut, sun: SunDim,
  globe: Globe, help: Question, info: Info, qr: QrCode, edit: PencilSimple, device: DeviceMobile, watch: Watch, moon: Moon,
  trash: Trash, key: Key, eye: Eye, laptop: Laptop, palette: Palette, sharenet: ShareNetwork, history: ClockCounterClockwise, download: DownloadSimple,
}

export type IconName = string
export function Icon({ name, size = 24, label, duo, stroke, weight }: { name: IconName; size?: number; label?: string; duo?: boolean; stroke?: number; weight?: IconWeight }) {
  const C = MAP[name] ?? SquaresFour
  const w: IconWeight = weight ?? (duo ? 'duotone' : stroke && stroke >= 2 ? 'bold' : 'regular')
  return <C size={size} weight={w} aria-hidden={label ? undefined : true} aria-label={label} role={label ? 'img' : undefined} style={{ flex: 'none' }} />
}

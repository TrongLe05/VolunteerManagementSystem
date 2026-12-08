import {
  Award,
  Flame,
  Footprints,
  Heart,
  Lock,
  Shield,
  Sparkles,
  Star,
  Trophy,
  Zap,
  type LucideIcon,
} from "lucide-react";

interface CreditAchievementsSectionProps {
  activitiesCount: number;
  checkInCount: number;
  totalCreditDays: number;
}

interface AchievementItem {
  id: string;
  title: string;
  subtitle: string;
  unlocked: boolean;
  icon: LucideIcon;
  unlockedBg: string;
  unlockedColor: string;
}

export function CreditAchievementsSection({
  activitiesCount,
  checkInCount,
  totalCreditDays,
}: CreditAchievementsSectionProps) {
  const achievements: AchievementItem[] = [
    {
      id: "first-step",
      title: "Bước chân đầu tiên",
      subtitle: "Check-in đầu tiên",
      unlocked: checkInCount >= 1,
      icon: Footprints,
      unlockedBg: "bg-amber-50",
      unlockedColor: "text-amber-600",
    },
    {
      id: "active-5",
      title: "Năng động",
      subtitle: "5 hoạt động",
      unlocked: activitiesCount >= 5,
      icon: Zap,
      unlockedBg: "bg-blue-50",
      unlockedColor: "text-blue-600",
    },
    {
      id: "proactive-10",
      title: "Tích cực",
      subtitle: "10 hoạt động",
      unlocked: activitiesCount >= 10,
      icon: Flame,
      unlockedBg: "bg-orange-50",
      unlockedColor: "text-orange-600",
    },
    {
      id: "diligent-10",
      title: "Chuyên cần",
      subtitle: "Check-in 10 lần",
      unlocked: checkInCount >= 10,
      icon: Award,
      unlockedBg: "bg-emerald-50",
      unlockedColor: "text-emerald-600",
    },
    {
      id: "warrior-50",
      title: "Chiến binh",
      subtitle: "Check-in 50 lần",
      unlocked: checkInCount >= 50,
      icon: Shield,
      unlockedBg: "bg-indigo-50",
      unlockedColor: "text-indigo-600",
    },
    {
      id: "star-5days",
      title: "Ngôi sao",
      subtitle: "5 ngày công",
      unlocked: totalCreditDays >= 5,
      icon: Star,
      unlockedBg: "bg-yellow-50",
      unlockedColor: "text-yellow-600",
    },
    {
      id: "legend-15days",
      title: "Huyền thoại",
      subtitle: "15 ngày công",
      unlocked: totalCreditDays >= 15,
      icon: Sparkles,
      unlockedBg: "bg-violet-50",
      unlockedColor: "text-violet-600",
    },
    {
      id: "golden-heart-20",
      title: "Tấm lòng vàng",
      subtitle: "20 hoạt động",
      unlocked: activitiesCount >= 20,
      icon: Heart,
      unlockedBg: "bg-rose-50",
      unlockedColor: "text-rose-600",
    },
  ];

  const unlockedCount = achievements.filter((a) => a.unlocked).length;

  return (
    <section className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-xs">
      <div className="flex items-center gap-2 mb-4">
        <Trophy className="size-4 text-[#16317e]" />
        <h2 className="text-[15px] font-bold text-slate-900">Thành tựu</h2>
        <span className="text-xs font-medium text-slate-400">
          · {unlockedCount}/{achievements.length}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-3.5 lg:grid-cols-4">
        {achievements.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.id}
              className={`flex flex-col items-center justify-center rounded-xl border px-4 py-5 text-center transition-all ${
                item.unlocked
                  ? "border-slate-200/90 bg-white shadow-2xs hover:border-blue-200"
                  : "border-slate-200/70 bg-white/80"
              }`}
            >
              <div
                className={`mb-2.5 flex size-10 items-center justify-center rounded-full ${
                  item.unlocked
                    ? `${item.unlockedBg} ${item.unlockedColor}`
                    : "bg-slate-100 text-slate-400"
                }`}
              >
                {item.unlocked ? (
                  <Icon className="size-5" />
                ) : (
                  <Lock className="size-4" />
                )}
              </div>

              <p
                className={`text-xs sm:text-[13px] font-bold leading-snug ${
                  item.unlocked ? "text-slate-900" : "text-slate-500"
                }`}
              >
                {item.title}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-400">
                {item.subtitle}
              </p>
            </div>
          );
        })}
      </div>
    </section>
  );
}

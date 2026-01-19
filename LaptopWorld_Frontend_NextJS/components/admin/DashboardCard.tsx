import { Card, CardContent } from "@/components/ui/card";
import { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface DashboardCardProps {
  title: string;
  value: string;
  icon: LucideIcon;
  trend?: number;
  subtitle?: string;
  iconBgColor?: string;
}

export const DashboardCard = ({
  title,
  value,
  icon: Icon,
  trend,
  subtitle,
  iconBgColor = "bg-accent/10",
}: DashboardCardProps) => {
  return (
    <Card className="hover:shadow-lg transition-shadow duration-200">
      <CardContent className="p-4 md:p-6">
        <div className="flex items-start justify-between">
          <div className="space-y-1 flex-1">
            <p className="text-sm text-muted-foreground font-medium">{title}</p>
            <p className="text-2xl md:text-3xl font-bold text-foreground">{value}</p>
            {subtitle && (
              <p className="text-xs text-muted-foreground mt-1">{subtitle}</p>
            )}
            {trend !== undefined && (
              <div className="flex items-center gap-1 mt-2">
                <span
                  className={cn(
                    "text-xs font-semibold",
                    trend >= 0 ? "text-[hsl(var(--success))]" : "text-destructive"
                  )}
                >
                  {trend >= 0 ? "+" : ""}{trend}%
                </span>
                <span className="text-xs text-muted-foreground">so với tháng trước</span>
              </div>
            )}
          </div>
          <div className={cn("p-3 rounded-lg", iconBgColor)}>
            <Icon className="w-6 h-6 md:w-7 md:h-7 text-accent" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

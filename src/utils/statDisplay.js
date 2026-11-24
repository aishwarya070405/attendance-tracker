import { AlertCircle, AlertTriangle, CheckCircle2, MinusCircle } from 'lucide-react';

export const STATUS_STYLES = {
  safe: {
    label: 'Safe',
    icon: CheckCircle2,
    badgeClass: 'bg-green-100 text-green-800 border-green-200',
    barClass: 'bg-green-600',
    textClass: 'text-green-700',
  },
  borderline: {
    label: 'Borderline',
    icon: AlertTriangle,
    badgeClass: 'bg-amber-100 text-amber-800 border-amber-200',
    barClass: 'bg-amber-500',
    textClass: 'text-amber-700',
  },
  danger: {
    label: 'Danger',
    icon: AlertCircle,
    badgeClass: 'bg-red-100 text-red-800 border-red-200',
    barClass: 'bg-red-600',
    textClass: 'text-red-700',
  },
  neutral: {
    label: 'No data',
    icon: MinusCircle,
    badgeClass: 'bg-slate-100 text-slate-600 border-slate-200',
    barClass: 'bg-slate-300',
    textClass: 'text-slate-500',
  },
};

export function getAttendanceMessage(stat, target) {
  if (!stat.held) {
    return 'Mark or add baseline classes to see attendance guidance.';
  }

  if (stat.status === 'danger') {
    const unit = stat.mustAttend === 1 ? 'class' : 'classes';
    return `Attend the next ${stat.mustAttend} ${unit} in a row to get back to ${target}%`;
  }

  if (stat.canMiss === 0) {
    return "Don't miss the next class!";
  }

  const unit = stat.canMiss === 1 ? 'class' : 'classes';
  return `You can miss ${stat.canMiss} more ${unit}`;
}

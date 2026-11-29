import { APP_NAME } from '../config';

const TONE_STYLES = {
  healthy: {
    card: 'bg-healthy-fill border-healthy-border text-ink',
    dot: 'bg-healthy-strong',
    pill: 'bg-surface/80 border-healthy-border text-ink',
  },
  dry: {
    card: 'bg-dry-fill border-dry-border text-ink',
    dot: 'bg-dry-strong',
    pill: 'bg-surface/80 border-dry-border text-ink',
  },
  wilted: {
    card: 'bg-wilted-fill border-wilted-border text-ink',
    dot: 'bg-wilted-strong',
    pill: 'bg-surface/80 border-wilted-border text-ink',
  },
  neutral: {
    card: 'bg-surface border-border text-ink',
    dot: 'bg-muted',
    pill: 'bg-cream border-border text-ink',
  },
};

export function getToneStyles(tone = 'neutral') {
  return TONE_STYLES[tone] ?? TONE_STYLES.neutral;
}

export function ForestHeader({ subtitle, headline, isStandalone = false, isOnline = true }) {
  return (
    <header
      className={`rounded-b-[24px] bg-forest px-4 pb-6 pt-4 text-cream ${
        isStandalone ? 'safe-area-top' : ''
      }`}
    >
      <div className="mx-auto max-w-[480px]">
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs font-extrabold tracking-wider text-cream/80 uppercase">
            {APP_NAME}
          </span>
          {!isOnline && (
            <span className="rounded-full border border-cream/30 px-3 py-1 text-xs font-semibold text-cream">
              Offline mode
            </span>
          )}
        </div>

        {subtitle && (
          <p className="mt-3 text-sm font-semibold text-cream/85">{subtitle}</p>
        )}

        <h1 className="font-display mt-1 text-display-md font-extrabold text-cream">
          {headline}
        </h1>
      </div>
    </header>
  );
}

export function Card({ children, className = '', tone }) {
  const toneStyle = tone ? getToneStyles(tone).card : 'border-border bg-surface text-ink';

  return (
    <div
      className={`rounded-[24px] border p-6 shadow-[0_8px_24px_rgba(18,38,27,0.08)] ${toneStyle} ${className}`}
    >
      {children}
    </div>
  );
}

export function Button({
  children,
  variant = 'primary',
  type = 'button',
  className = '',
  ...props
}) {
  const base =
    'inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full px-4 text-sm font-semibold transition-colors disabled:opacity-50';

  const variants = {
    primary: 'bg-forest text-cream hover:bg-forest/90',
    secondary: 'border border-border bg-surface text-ink hover:bg-cream',
    ghost: 'min-h-[44px] px-2 text-forest hover:underline',
  };

  return (
    <button
      type={type}
      className={`${base} ${variants[variant] ?? variants.primary} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

export function Row({ children, onClick, className = '', ...props }) {
  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className={`flex min-h-[48px] w-full items-center justify-between gap-3 py-3 text-left ${className}`}
        {...props}
      >
        {children}
      </button>
    );
  }

  return (
    <div className={`flex items-center justify-between gap-3 py-3 ${className}`} {...props}>
      {children}
    </div>
  );
}

export function StatusBadge({ label, tone = 'neutral', className = '' }) {
  const styles = getToneStyles(tone);

  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold ${styles.pill} ${className}`}
    >
      <span aria-hidden="true" className={`h-2 w-2 rounded-full ${styles.dot}`} />
      <span>{label}</span>
    </span>
  );
}

export function SectionTitle({ children, right, className = '' }) {
  return (
    <div className={`flex items-center justify-between gap-3 ${className}`}>
      <h2 className="text-xs font-extrabold tracking-wider text-muted uppercase">{children}</h2>
      {right}
    </div>
  );
}

export function PillTabs({ tabs, activeId, onChange, ariaLabel = 'Sections' }) {
  return (
    <div role="tablist" aria-label={ariaLabel} className="flex flex-wrap gap-2">
      {tabs.map((tab) => {
        const isActive = tab.id === activeId;

        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(tab.id)}
            className={`min-h-[44px] rounded-full px-4 text-sm font-semibold transition-colors ${
              isActive
                ? 'bg-forest text-cream'
                : 'border border-border bg-surface text-ink hover:bg-surface/80'
            }`}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}

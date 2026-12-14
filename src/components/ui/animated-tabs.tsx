import { motion } from 'framer-motion';
import type { ReactNode } from 'react';

export interface AnimatedTabItem<T extends string> {
  id: T;
  label: string;
  icon?: ReactNode;
  badge?: string | number;
}

interface AnimatedTabsProps<T extends string> {
  tabs: AnimatedTabItem<T>[];
  activeTab: T;
  onChange: (id: T) => void;
  layoutId?: string;
  className?: string;
}

/**
 * 21st.dev-inspired segmented control with a spring-animated sliding pill indicator.
 */
export function AnimatedTabs<T extends string>({
  tabs,
  activeTab,
  onChange,
  layoutId = 'norva-active-tab',
  className = '',
}: AnimatedTabsProps<T>) {
  return (
    <div
      className={`liquid-glass-pill inline-flex flex-wrap items-center gap-1 rounded-full p-1.5 ${className}`}
      role="tablist"
    >
      {tabs.map((tab) => {
        const isActive = tab.id === activeTab;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(tab.id)}
            className={`relative inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors duration-200 ${
              isActive ? 'text-white' : 'text-[#5A5A66] hover:text-[#17171C]'
            }`}
          >
            {isActive && (
              <motion.span
                layoutId={layoutId}
                transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                className="absolute inset-0 rounded-full bg-[#17171C] shadow-sm"
              />
            )}
            <span className="relative z-10 inline-flex items-center gap-1.5">
              {tab.icon}
              <span>{tab.label}</span>
              {tab.badge !== undefined && (
                <span
                  className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] leading-none ${
                    isActive
                      ? 'bg-[#7B5CF0] text-white'
                      : 'bg-black/[0.06] text-[#5A5A66]'
                  }`}
                >
                  {tab.badge}
                </span>
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}

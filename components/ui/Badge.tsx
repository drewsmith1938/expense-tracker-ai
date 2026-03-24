import { Category } from '@/lib/types';
import { CATEGORY_BG, CATEGORY_ICONS } from '@/lib/constants';
import { clsx } from 'clsx';

interface BadgeProps {
  category: Category;
  size?: 'sm' | 'md';
}

export function Badge({ category, size = 'md' }: BadgeProps) {
  return (
    <span
      className={clsx(
        'inline-flex items-center gap-1 font-medium rounded-full',
        CATEGORY_BG[category],
        size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-3 py-1 text-sm'
      )}
    >
      <span>{CATEGORY_ICONS[category]}</span>
      {category}
    </span>
  );
}

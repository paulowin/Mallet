import type { Category } from '../../domain/types';

interface Props {
  category?: Pick<Category, 'icon' | 'color'>;
  size?: 'sm' | 'md' | 'lg';
}

const SIZES = { sm: 'h-9 w-9 text-base', md: 'h-11 w-11 text-xl', lg: 'h-14 w-14 text-2xl' };

/** Pastille ronde pastel avec l'emoji de la catégorie, comme dans la liste Financy. */
export function CategoryIcon({ category, size = 'md' }: Props) {
  const color = category?.color ?? '#9DA7D0';
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-full ${SIZES[size]}`}
      style={{ backgroundColor: `${color}2E` }}
      aria-hidden
    >
      {category?.icon ?? '❔'}
    </span>
  );
}

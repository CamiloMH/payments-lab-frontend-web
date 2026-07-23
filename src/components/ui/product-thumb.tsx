import { cn } from '@/lib/cn';

import { GradientThumb } from './gradient-thumb';

export interface ProductThumbProps {
  id: string;
  label?: string;
  imageUrl?: string | null;
  className?: string;
}

/** Miniatura de producto: `<img>` real si hay `imageUrl`, si no cae al `GradientThumb` determinista. */
export function ProductThumb({
  id,
  label,
  imageUrl,
  className,
}: ProductThumbProps) {
  if (imageUrl) {
    return (
      <div
        className={cn(
          'relative overflow-hidden border-b border-border',
          className,
        )}
      >
        <img
          src={imageUrl}
          alt={label ?? ''}
          className="h-full w-full object-cover"
        />
      </div>
    );
  }
  return <GradientThumb id={id} label={label} className={className} />;
}

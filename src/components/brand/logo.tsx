import Image from 'next/image';

const LOGOS = {
  dark: {
    full: { src: '/brand/orbita-fundo-escuro.svg', width: 484, height: 160 },
    symbol: { src: '/brand/orbita-simbolo-fundo-escuro.svg', width: 132, height: 132 },
  },
  light: {
    full: { src: '/brand/orbita-fundo-claro.svg', width: 484, height: 160 },
    symbol: { src: '/brand/orbita-simbolo-fundo-claro.svg', width: 132, height: 132 },
  },
};

export function Logo({
  variant = 'full',
  theme = 'dark',
  className,
}: {
  variant?: 'full' | 'symbol';
  theme?: keyof typeof LOGOS;
  className?: string;
}) {
  return <Image {...LOGOS[theme][variant]} alt="Orbita" priority className={className} />;
}

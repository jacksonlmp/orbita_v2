export const profile = {
  name: process.env.NEXT_PUBLIC_USER_NAME ?? 'Jackson',
};

export const initials = (name: string) =>
  name
    .split(' ')
    .map((part) => part.charAt(0))
    .slice(0, 2)
    .join('')
    .toUpperCase();

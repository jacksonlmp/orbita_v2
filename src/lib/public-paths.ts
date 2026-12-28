const PUBLIC_PATHS = ['/entrar', '/cadastro', '/esqueci-senha', '/redefinir-senha'];

export const isPublicPath = (path: string) => PUBLIC_PATHS.includes(path);

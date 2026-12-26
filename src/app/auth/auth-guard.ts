import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService, UserRole } from './auth';

/**
 * Protege rotas: sem login, manda para /login. Com data: { role: '...' } na rota,
 * também confere o tipo de usuário.
 *
 * Importante: isto é só experiência de uso. A segurança de verdade está no RLS do banco,
 * porque qualquer pessoa consegue alterar o JavaScript do próprio navegador.
 */
export const authGuard: CanActivateFn = async (route) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  // Espera a sessão salva terminar de carregar (importante ao recarregar a página).
  await auth.pronto;

  if (!auth.isLoggedIn) {
    return router.createUrlTree(['/login']);
  }

  const exigido = route.data?.['role'] as UserRole | undefined;
  if (exigido && !auth.temAcesso(exigido)) {
    return router.createUrlTree(['/' + auth.rotaInicial]);
  }

  return true;
};
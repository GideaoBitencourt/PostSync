import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../auth/auth';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './login.html',
  styleUrls: ['./login.css']
})
export class Login {

  loginForm: FormGroup;
  showPassword = false;
  isSubmitting = false;
  loginError: string | null = null;
  staffLoginMode = false;

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private authService: AuthService
  ) {
    this.loginForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      senha: ['', [Validators.required, Validators.minLength(6)]]
    });
  }

  get email() {
    return this.loginForm.get('email');
  }

  get senha() {
    return this.loginForm.get('senha');
  }

  togglePasswordVisibility(): void {
    this.showPassword = !this.showPassword;
  }

  async onSubmit(): Promise<void> {
    this.loginError = null;

    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }

    this.isSubmitting = true;
    const { email, senha } = this.loginForm.value;
    const resultado = await this.authService.login(email, senha);
    this.isSubmitting = false;

    if (!resultado.ok) {
      this.loginError = resultado.mensagem ?? 'Não foi possível entrar.';
      return;
    }

    if (this.staffLoginMode && !this.authService.temAcesso('frentista')) {
      await this.authService.logout();
      this.loginError = 'Esta conta não tem acesso ao painel do frentista.';
      return;
    }

    this.router.navigate(['/' + this.authService.rotaInicial]);
  }

  toggleStaffLoginMode(): void {
    this.staffLoginMode = !this.staffLoginMode;
    this.loginError = null;
  }

  goToRegister(): void {
    this.router.navigate(['/cadastro']);
  }

  goToHome(): void {
    this.router.navigate(['/post-sync']);
  }
}

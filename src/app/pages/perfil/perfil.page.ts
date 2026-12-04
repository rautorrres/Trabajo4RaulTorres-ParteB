import { Component, inject, signal } from '@angular/core';
import { addIcons } from 'ionicons';
import { linkOutline, shieldCheckmarkOutline, copyOutline } from 'ionicons/icons';
import { IonContent, IonButton, IonIcon, IonInput, IonItem, IonToggle, IonList, ToastController } from '@ionic/angular/standalone';
import { CuentasService } from '../../services/cuentas.service';

@Component({
  selector: 'app-perfil',
  imports: [IonContent, IonButton, IonIcon, IonInput, IonItem, IonToggle, IonList],
  templateUrl: './perfil.page.html',
})
export class PerfilPage {
  readonly cuentas = inject(CuentasService);
  private readonly toast = inject(ToastController);

  nombre = signal(this.cuentas.perfil().nombre);
  correo = signal(this.cuentas.perfil().correo);
  codigo = signal('');

  constructor() {
    addIcons({ linkOutline, shieldCheckmarkOutline, copyOutline });
  }

  async vincular(): Promise<void> {
    const correo = this.correo().trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(correo)) {
      await this.aviso('Escribe un correo válido', 'warning');
      return;
    }
    this.cuentas.actualizarPerfil({ nombre: this.nombre().trim(), correo, vinculada: true });
    await this.aviso('Cuenta vinculada', 'success');
  }

  desvincular(): void {
    this.cuentas.actualizarPerfil({ correo: '', vinculada: false });
    this.correo.set('');
  }

  generarCodigo(): void {
    this.codigo.set(this.cuentas.generarCodigo());
  }

  async copiar(): Promise<void> {
    try {
      await navigator.clipboard.writeText(this.codigo());
      await this.aviso('Código copiado', 'success');
    } catch {
      await this.aviso('No se pudo copiar: selecciónalo y cópialo a mano', 'warning');
    }
  }

  private async aviso(message: string, color: string): Promise<void> {
    const t = await this.toast.create({ message, duration: 2000, color, position: 'top' });
    await t.present();
  }
}

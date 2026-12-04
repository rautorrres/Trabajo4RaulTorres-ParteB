import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { IonContent, IonButton, IonInput, IonItem, ToastController } from '@ionic/angular/standalone';
import { CuentasService } from '../../services/cuentas.service';

@Component({
  selector: 'app-crear-o-unirse',
  imports: [IonContent, IonButton, IonInput, IonItem, FormsModule],
  templateUrl: './crear-o-unirse.page.html',
})
export class CrearOUnirsePage {
  private readonly cuentas = inject(CuentasService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastController);

  nombre = signal('');
  integrantes = signal('');
  codigo = signal('');

  async crear(): Promise<void> {
    const nombre = this.nombre().trim();
    if (nombre.length < 3) {
      await this.aviso('Escribe un nombre de grupo de al menos 3 letras', 'warning');
      return;
    }
    this.cuentas.crearGrupo(nombre, this.integrantes().split(','));
    await this.router.navigateByUrl('/tabs/inicio');
  }

  async unirse(): Promise<void> {
    const grupo = this.cuentas.unirsePorCodigo(this.codigo());
    if (!grupo) {
      await this.aviso('El código no es válido. Pide uno nuevo desde Perfil > Invitar al grupo', 'warning');
      return;
    }
    await this.router.navigateByUrl('/tabs/inicio');
  }

  async ejemplo(): Promise<void> {
    this.cuentas.cargarEjemplo();
    await this.router.navigateByUrl('/tabs/inicio');
  }

  private async aviso(message: string, color: string): Promise<void> {
    const t = await this.toast.create({ message, duration: 2200, color, position: 'bottom' });
    await t.present();
  }
}

import { Component, inject } from '@angular/core';
import { IonContent, IonHeader, IonToolbar, IonTitle, IonButtons, IonBackButton, IonButton, ToastController } from '@ionic/angular/standalone';
import { CuentasService } from '../../services/cuentas.service';
import { ClpPipe } from '../../pipes-clp';

@Component({
  selector: 'app-notificaciones',
  imports: [IonContent, IonHeader, IonToolbar, IonTitle, IonButtons, IonBackButton, IonButton, ClpPipe],
  templateUrl: './notificaciones.page.html',
})
export class NotificacionesPage {
  readonly cuentas = inject(CuentasService);
  private readonly toast = inject(ToastController);

  async resolver(id: string, confirmado: boolean): Promise<void> {
    this.cuentas.resolverPago(id, confirmado);
    const t = await this.toast.create({
      message: confirmado ? 'Pago confirmado: los saldos se actualizaron' : 'Pago rechazado: no se descuenta de la deuda',
      duration: 2200,
      color: confirmado ? 'success' : 'medium',
      position: 'top',
    });
    await t.present();
  }
}

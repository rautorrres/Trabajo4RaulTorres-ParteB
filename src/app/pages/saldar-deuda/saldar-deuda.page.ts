import { Component, inject } from '@angular/core';
import { addIcons } from 'ionicons';
import { arrowForwardOutline, checkmarkCircleOutline } from 'ionicons/icons';
import { IonContent, IonHeader, IonToolbar, IonTitle, IonButtons, IonBackButton, IonButton, IonIcon, IonList, IonItem, IonLabel, ToastController } from '@ionic/angular/standalone';
import { CuentasService } from '../../services/cuentas.service';
import { Transferencia } from '../../models/modelos';
import { ClpPipe } from '../../pipes-clp';

@Component({
  selector: 'app-saldar-deuda',
  imports: [IonContent, IonHeader, IonToolbar, IonTitle, IonButtons, IonBackButton, IonButton, IonIcon, IonList, IonItem, IonLabel, ClpPipe],
  templateUrl: './saldar-deuda.page.html',
})
export class SaldarDeudaPage {
  readonly cuentas = inject(CuentasService);
  private readonly toast = inject(ToastController);

  constructor() {
    addIcons({ arrowForwardOutline, checkmarkCircleOutline });
  }

  async marcar(t: Transferencia): Promise<void> {
    this.cuentas.marcarPagado(t);
    const msg = await this.toast.create({
      message: 'Pago marcado: queda esperando la confirmación de quien lo recibe',
      duration: 2600,
      color: 'success',
      position: 'top',
    });
    await msg.present();
  }
}

import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { IonContent, IonList, IonItem, IonLabel, IonButton, ModalController } from '@ionic/angular/standalone';
import { CuentasService } from '../../services/cuentas.service';

@Component({
  selector: 'app-selector-grupos',
  imports: [IonContent, IonList, IonItem, IonLabel, IonButton],
  templateUrl: './selector-grupos.component.html',
  host: { class: 'ion-page' }, // necesario para que ion-content tenga alto dentro de la hoja inferior
})
export class SelectorGruposComponent {
  readonly cuentas = inject(CuentasService);
  private readonly modal = inject(ModalController);
  private readonly router = inject(Router);

  async elegir(id: string): Promise<void> {
    this.cuentas.seleccionarGrupo(id);
    await this.modal.dismiss();
  }

  async crearOtro(): Promise<void> {
    await this.modal.dismiss();
    await this.router.navigateByUrl('/crear-o-unirse');
  }
}

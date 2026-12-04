import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { addIcons } from 'ionicons';
import { chevronDownOutline, notificationsOutline, swapHorizontalOutline } from 'ionicons/icons';
import { IonContent, IonHeader, IonToolbar, IonButton, IonButtons, IonIcon, IonModal, IonList, IonItem, IonLabel, IonBadge } from '@ionic/angular/standalone';
import { SelectorGruposComponent } from '../../components/selector-grupos/selector-grupos.component';
import { CuentasService, YO } from '../../services/cuentas.service';
import { ClpPipe } from '../../pipes-clp';

@Component({
  selector: 'app-inicio',
  imports: [IonContent, IonHeader, IonToolbar, IonButton, IonButtons, IonIcon, IonModal, IonList, IonItem, IonLabel, IonBadge, RouterLink, SelectorGruposComponent],
  templateUrl: './inicio.page.html',
})
export class InicioPage {
  readonly cuentas = inject(CuentasService);
  readonly yo = YO;
  private readonly clp = new ClpPipe();

  constructor() {
    addIcons({ chevronDownOutline, notificationsOutline, swapHorizontalOutline });
  }

  /** Muestra un monto o puntos si la persona activó «Ocultar montos». */
  monto(valor: number): string {
    return this.cuentas.perfil().ocultarMontos ? '$•••' : this.clp.transform(Math.abs(valor));
  }

  get avisos(): number {
    return this.cuentas.perfil().avisarPagos ? this.cuentas.pendientes().length : 0;
  }

  get fondo(): string {
    const s = this.cuentas.saldoNeto();
    return s > 0 ? '#1e8e5a' : s < 0 ? '#c0392b' : '#0e7c7b';
  }

  get leyenda(): string {
    const s = this.cuentas.saldoNeto();
    return s > 0 ? 'Te deben en total' : s < 0 ? 'Debes en total' : 'Estás al día';
  }
}

import { Component, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { addIcons } from 'ionicons';
import { cartOutline, swapHorizontalOutline, trashOutline } from 'ionicons/icons';
import {
  IonContent, IonSegment, IonSegmentButton, IonLabel, IonList, IonItem, IonIcon, IonNote,
  IonItemSliding, IonItemOptions, IonItemOption, AlertController, ToastController,
} from '@ionic/angular/standalone';
import { CuentasService } from '../../services/cuentas.service';
import { Movimiento } from '../../models/modelos';
import { ClpPipe } from '../../pipes-clp';

type Filtro = 'todos' | 'gasto' | 'pago';

@Component({
  selector: 'app-historial',
  imports: [IonContent, IonSegment, IonSegmentButton, IonLabel, IonList, IonItem, IonIcon, IonNote, IonItemSliding, IonItemOptions, IonItemOption, DatePipe, ClpPipe],
  templateUrl: './historial.page.html',
})
export class HistorialPage {
  readonly cuentas = inject(CuentasService);
  private readonly alertas = inject(AlertController);
  private readonly toast = inject(ToastController);
  readonly filtro = signal<Filtro>('todos');
  readonly lista = computed(() => {
    const f = this.filtro();
    return this.cuentas.movimientos().filter((m) => f === 'todos' || m.tipo === f);
  });

  constructor() {
    addIcons({ cartOutline, swapHorizontalOutline, trashOutline });
  }

  cambiar(valor: unknown): void {
    if (valor === 'todos' || valor === 'gasto' || valor === 'pago') this.filtro.set(valor);
  }

  etiquetaEstado(m: Movimiento): string {
    return m.estado === 'pendiente' ? 'Esperando confirmación' : m.estado === 'rechazado' ? 'Rechazado' : '';
  }

  /** Desliza un gasto hacia la izquierda y pide confirmación antes de eliminarlo. */
  async eliminar(m: Movimiento, deslizable: IonItemSliding): Promise<void> {
    await deslizable.close();
    const alerta = await this.alertas.create({
      header: 'Eliminar gasto',
      message: `¿Eliminar «${m.descripcion}»? Los saldos se recalculan.`,
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        {
          text: 'Eliminar',
          role: 'destructive',
          handler: () => {
            this.cuentas.eliminarGasto(m.id);
            void this.toast.create({ message: 'Gasto eliminado', duration: 1800, position: 'top' }).then((t) => t.present());
          },
        },
      ],
    });
    await alerta.present();
  }
}

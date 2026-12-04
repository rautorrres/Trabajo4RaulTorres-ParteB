import { Component, effect, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { addIcons } from 'ionicons';
import { cameraOutline, closeCircle } from 'ionicons/icons';
import {
  IonContent, IonButton, IonIcon, IonInput, IonItem, IonSelect, IonSelectOption, IonCheckbox, IonList, IonListHeader,
  ToastController,
} from '@ionic/angular/standalone';
import { CuentasService, YO } from '../../services/cuentas.service';
import { ClpPipe } from '../../pipes-clp';

@Component({
  selector: 'app-nuevo',
  imports: [IonContent, IonButton, IonIcon, IonInput, IonItem, IonSelect, IonSelectOption, IonCheckbox, IonList, IonListHeader, FormsModule, ClpPipe],
  templateUrl: './nuevo.page.html',
})
export class NuevoPage {
  readonly cuentas = inject(CuentasService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastController);

  monto = signal<number | null>(null);
  descripcion = signal('');
  pagadoPor = signal<string>(YO);
  /** Ids de quienes se reparten el gasto. */
  participantes = signal<string[]>([]);
  intento = signal(false);
  foto = signal<string | null>(null);

  constructor() {
    addIcons({ cameraOutline, closeCircle });
    // al cambiar de grupo, por defecto participan todos
    effect(() => {
      const g = this.cuentas.grupoActivo();
      this.participantes.set(g ? g.miembros.map((m) => m.id) : []);
      this.pagadoPor.set(YO);
    });
  }

  /** Reduce la imagen (máx. 480 px, JPEG) para que quepa en el almacenamiento local. */
  async elegirFoto(evento: Event): Promise<void> {
    const entrada = evento.target as HTMLInputElement;
    const archivo = entrada.files?.[0];
    entrada.value = '';
    if (!archivo || !archivo.type.startsWith('image/')) return;
    try {
      const url = URL.createObjectURL(archivo);
      const img = await new Promise<HTMLImageElement>((ok, mal) => {
        const i = new Image();
        i.onload = () => ok(i);
        i.onerror = () => mal(new Error('imagen no válida'));
        i.src = url;
      });
      const escala = Math.min(1, 480 / Math.max(img.width, img.height));
      const lienzo = document.createElement('canvas');
      lienzo.width = Math.round(img.width * escala);
      lienzo.height = Math.round(img.height * escala);
      lienzo.getContext('2d')?.drawImage(img, 0, 0, lienzo.width, lienzo.height);
      URL.revokeObjectURL(url);
      this.foto.set(lienzo.toDataURL('image/jpeg', 0.7));
    } catch {
      await this.aviso('No se pudo leer la foto', 'warning');
    }
  }

  alternar(id: string, marcado: boolean): void {
    this.participantes.update((lista) => (marcado ? [...new Set([...lista, id])] : lista.filter((x) => x !== id)));
  }

  get errorMonto(): string {
    const m = this.monto();
    return m === null || !Number.isFinite(m) || m <= 0 ? 'Ingresa un monto mayor a cero' : '';
  }

  get errorDescripcion(): string {
    return this.descripcion().trim().length < 2 ? 'Describe el gasto (mínimo 2 letras)' : '';
  }

  get errorParticipantes(): string {
    return this.participantes().length === 0 ? 'Elige al menos un integrante' : '';
  }

  get porPersona(): number {
    const m = this.monto();
    const n = this.participantes().length;
    return m && n ? Math.round(m / n) : 0;
  }

  async guardar(): Promise<void> {
    this.intento.set(true);
    if (this.errorMonto || this.errorDescripcion || this.errorParticipantes) {
      await this.aviso('Revisa los campos marcados', 'warning');
      return;
    }
    this.cuentas.agregarGasto({
      descripcion: this.descripcion(),
      monto: this.monto() as number,
      pagadoPor: this.pagadoPor(),
      participantes: this.participantes(),
      foto: this.foto() ?? undefined,
    });
    this.monto.set(null);
    this.descripcion.set('');
    this.foto.set(null);
    this.intento.set(false);
    await this.aviso('Gasto guardado', 'success');
    await this.router.navigateByUrl('/tabs/historial');
  }

  private async aviso(message: string, color: string): Promise<void> {
    const t = await this.toast.create({ message, duration: 2000, color, position: 'top' });
    await t.present();
  }
}

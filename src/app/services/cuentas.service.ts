import { Injectable, computed, effect, signal } from '@angular/core';
import { Grupo, Miembro, Movimiento, Perfil, Transferencia } from '../models/modelos';

const CLAVE = 'cuentaclara.v1';
export const YO = 'yo';
const PERFIL_INICIAL: Perfil = { nombre: '', correo: '', vinculada: false, avisarPagos: true, ocultarMontos: false };

function nuevoId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

/**
 * Estado de la aplicación: grupos, integrantes, movimientos y perfil.
 * Usa señales de Angular y se guarda en el almacenamiento local del dispositivo,
 * de modo que funciona sin conexión.
 */
@Injectable({ providedIn: 'root' })
export class CuentasService {
  private readonly _grupos = signal<Grupo[]>([]);
  private readonly _movimientos = signal<Movimiento[]>([]);
  private readonly _activoId = signal<string | null>(null);
  private readonly _perfil = signal<Perfil>({ ...PERFIL_INICIAL });

  readonly grupos = this._grupos.asReadonly();
  readonly perfil = this._perfil.asReadonly();

  readonly grupoActivo = computed<Grupo | null>(
    () => this._grupos().find((g) => g.id === this._activoId()) ?? null,
  );

  /** Movimientos del grupo activo, del más reciente al más antiguo. */
  readonly movimientos = computed<Movimiento[]>(() =>
    this._movimientos()
      .filter((m) => m.grupoId === this._activoId())
      .sort((a, b) => b.fecha.localeCompare(a.fecha)),
  );

  /** Pagos que esperan la confirmación del receptor. */
  readonly pendientes = computed<Movimiento[]>(() =>
    this.movimientos().filter((m) => m.tipo === 'pago' && m.estado === 'pendiente'),
  );

  /** Saldo por integrante con solo lo confirmado: positivo = le deben, negativo = debe. */
  readonly saldos = computed(() => this.calcular(false));

  /** Igual que `saldos`, pero considerando también los pagos que esperan confirmación. */
  private readonly proyectados = computed(() => this.calcular(true));

  /** Saldo neto de la persona usuaria en el grupo activo. */
  readonly saldoNeto = computed<number>(
    () => this.saldos().find((s) => s.miembro.id === YO)?.saldo ?? 0,
  );

  /**
   * Transferencias sugeridas para saldar el grupo con el menor número de pagos
   * (se empareja al mayor deudor con el mayor acreedor). No repite pagos ya marcados.
   */
  readonly sugerencias = computed<Transferencia[]>(() => {
    const deudores = this.proyectados().filter((s) => s.saldo < 0).map((s) => ({ id: s.miembro.id, resto: -s.saldo }));
    const acreedores = this.proyectados().filter((s) => s.saldo > 0).map((s) => ({ id: s.miembro.id, resto: s.saldo }));
    deudores.sort((a, b) => b.resto - a.resto);
    acreedores.sort((a, b) => b.resto - a.resto);
    const lista: Transferencia[] = [];
    let i = 0;
    let j = 0;
    while (i < deudores.length && j < acreedores.length) {
      const monto = Math.min(deudores[i].resto, acreedores[j].resto);
      if (monto > 0) lista.push({ desde: deudores[i].id, hacia: acreedores[j].id, monto });
      deudores[i].resto -= monto;
      acreedores[j].resto -= monto;
      if (deudores[i].resto === 0) i++;
      if (acreedores[j].resto === 0) j++;
    }
    return lista;
  });

  constructor() {
    this.cargar();
    effect(() => this.guardar());
  }

  private calcular(incluirPendientes: boolean): { miembro: Miembro; saldo: number }[] {
    const grupo = this.grupoActivo();
    if (!grupo) return [];
    const mapa = new Map<string, number>(grupo.miembros.map((m) => [m.id, 0]));
    for (const mov of this.movimientos()) {
      if (mov.tipo === 'gasto') {
        mapa.set(mov.pagadoPor, (mapa.get(mov.pagadoPor) ?? 0) + mov.monto);
        this.repartir(mov.monto, mov.participantes).forEach((parte, id) =>
          mapa.set(id, (mapa.get(id) ?? 0) - parte),
        );
      } else {
        if (mov.estado === 'rechazado') continue;
        if (mov.estado === 'pendiente' && !incluirPendientes) continue;
        // pago: quien paga reduce su deuda y el receptor reduce lo que le deben
        mapa.set(mov.pagadoPor, (mapa.get(mov.pagadoPor) ?? 0) + mov.monto);
        for (const rec of mov.participantes) mapa.set(rec, (mapa.get(rec) ?? 0) - mov.monto);
      }
    }
    return grupo.miembros.map((miembro) => ({ miembro, saldo: mapa.get(miembro.id) ?? 0 }));
  }

  /** Reparte el monto en partes enteras; el resto se asigna de a $1 a los primeros. */
  private repartir(monto: number, ids: string[]): Map<string, number> {
    const partes = new Map<string, number>();
    if (ids.length === 0) return partes;
    const base = Math.floor(monto / ids.length);
    let resto = monto - base * ids.length;
    for (const id of ids) {
      partes.set(id, base + (resto > 0 ? 1 : 0));
      if (resto > 0) resto--;
    }
    return partes;
  }

  nombreDe(id: string): string {
    return this.grupoActivo()?.miembros.find((m) => m.id === id)?.nombre ?? 'Alguien';
  }

  // ---------- grupos ----------

  crearGrupo(nombre: string, nombresMiembros: string[]): Grupo {
    const vistos = new Set<string>(['yo']);
    const otros: Miembro[] = [];
    for (const n of nombresMiembros.map((x) => x.trim()).filter((x) => x.length > 0)) {
      if (vistos.has(n.toLowerCase())) continue;
      vistos.add(n.toLowerCase());
      otros.push({ id: nuevoId(), nombre: n });
    }
    const grupo: Grupo = {
      id: nuevoId(),
      nombre: nombre.trim(),
      miembros: [{ id: YO, nombre: 'Yo' }, ...otros.slice(0, 9)],
    };
    this._grupos.update((g) => [...g, grupo]);
    this._activoId.set(grupo.id);
    return grupo;
  }

  seleccionarGrupo(id: string): void {
    if (this._grupos().some((g) => g.id === id)) this._activoId.set(id);
  }

  /** Código de invitación del grupo activo: lleva el nombre del grupo y de sus integrantes. */
  generarCodigo(): string {
    const g = this.grupoActivo();
    if (!g) return '';
    const yo = this._perfil().nombre.trim() || 'Integrante';
    const nombres = g.miembros.map((m) => (m.id === YO ? yo : m.nombre));
    const json = JSON.stringify({ n: g.nombre, m: nombres });
    const base64 = btoa(String.fromCharCode(...new TextEncoder().encode(json)));
    return 'CC1-' + base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  /** Crea en este dispositivo el grupo descrito por un código de invitación. Devuelve null si el código no es válido. */
  unirsePorCodigo(codigo: string): Grupo | null {
    const limpio = codigo.trim();
    if (!limpio.startsWith('CC1-')) return null;
    try {
      const b64 = limpio.slice(4).replace(/-/g, '+').replace(/_/g, '/');
      const bytes = Uint8Array.from(atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4)), (c) => c.charCodeAt(0));
      const datos = JSON.parse(new TextDecoder().decode(bytes));
      if (typeof datos.n !== 'string' || !Array.isArray(datos.m)) return null;
      return this.crearGrupo(datos.n, datos.m.filter((x: unknown): x is string => typeof x === 'string'));
    } catch {
      return null;
    }
  }

  // ---------- movimientos ----------

  agregarGasto(datos: { descripcion: string; monto: number; pagadoPor: string; participantes: string[]; foto?: string }): void {
    const grupo = this.grupoActivo();
    if (!grupo) return;
    this._movimientos.update((lista) => [
      ...lista,
      {
        id: nuevoId(),
        grupoId: grupo.id,
        tipo: 'gasto',
        descripcion: datos.descripcion.trim(),
        monto: Math.round(datos.monto),
        pagadoPor: datos.pagadoPor,
        participantes: datos.participantes,
        fecha: new Date().toISOString(),
        ...(datos.foto ? { foto: datos.foto } : {}),
      },
    ]);
  }

  eliminarGasto(id: string): void {
    this._movimientos.update((l) => l.filter((m) => !(m.id === id && m.tipo === 'gasto')));
  }

  /** Quien paga marca el pago: queda «pendiente» hasta que el receptor lo confirme. */
  marcarPagado(t: Transferencia): void {
    const grupo = this.grupoActivo();
    if (!grupo || t.monto <= 0) return;
    this._movimientos.update((l) => [
      ...l,
      {
        id: nuevoId(),
        grupoId: grupo.id,
        tipo: 'pago',
        descripcion: `Pago de ${this.nombreDe(t.desde)} a ${this.nombreDe(t.hacia)}`,
        monto: t.monto,
        pagadoPor: t.desde,
        participantes: [t.hacia],
        fecha: new Date().toISOString(),
        estado: 'pendiente',
      },
    ]);
  }

  /** El receptor confirma (cuenta en los saldos) o rechaza (se descarta) un pago pendiente. */
  resolverPago(id: string, confirmado: boolean): void {
    this._movimientos.update((l) =>
      l.map((m) => (m.id === id && m.estado === 'pendiente' ? { ...m, estado: confirmado ? 'confirmado' : 'rechazado' } : m)),
    );
  }

  // ---------- perfil ----------

  actualizarPerfil(cambios: Partial<Perfil>): void {
    this._perfil.update((p) => ({ ...p, ...cambios }));
  }

  /** Crea un grupo de ejemplo con gastos y un pago para probar la aplicación. */
  cargarEjemplo(): void {
    const g = this.crearGrupo('Casa Los Aromos', ['Camila', 'Diego', 'Valentina']);
    const [yo, camila, diego, vale] = g.miembros.map((m) => m.id);
    const todos = [yo, camila, diego, vale];
    const dia = (atras: number) => new Date(Date.now() - atras * 86_400_000).toISOString();
    const base = { grupoId: g.id };
    this._movimientos.update((l) => [
      ...l,
      { ...base, id: nuevoId(), tipo: 'gasto', descripcion: 'Supermercado', monto: 42000, pagadoPor: yo, participantes: todos, fecha: dia(6) },
      { ...base, id: nuevoId(), tipo: 'gasto', descripcion: 'Cuenta de la luz', monto: 36500, pagadoPor: camila, participantes: todos, fecha: dia(4) },
      { ...base, id: nuevoId(), tipo: 'gasto', descripcion: 'Pizza del viernes', monto: 18900, pagadoPor: diego, participantes: [yo, diego, vale], fecha: dia(2) },
      { ...base, id: nuevoId(), tipo: 'pago', descripcion: 'Pago de Valentina a Yo', monto: 10000, pagadoPor: vale, participantes: [yo], fecha: dia(1), estado: 'confirmado' },
    ]);
  }

  // ---------- almacenamiento local ----------

  private cargar(): void {
    try {
      const crudo = localStorage.getItem(CLAVE);
      if (!crudo) return;
      const datos = JSON.parse(crudo);
      this._grupos.set(Array.isArray(datos.grupos) ? datos.grupos : []);
      this._movimientos.set(Array.isArray(datos.movimientos) ? datos.movimientos : []);
      this._activoId.set(typeof datos.activoId === 'string' ? datos.activoId : null);
      if (datos.perfil && typeof datos.perfil === 'object') this._perfil.set({ ...PERFIL_INICIAL, ...datos.perfil });
    } catch {
      /* datos dañados o almacenamiento no disponible: se parte vacío */
    }
  }

  private guardar(): void {
    const datos = { grupos: this._grupos(), movimientos: this._movimientos(), activoId: this._activoId(), perfil: this._perfil() };
    try {
      localStorage.setItem(CLAVE, JSON.stringify(datos));
    } catch {
      /* sin almacenamiento: la sesión sigue funcionando en memoria */
    }
  }
}

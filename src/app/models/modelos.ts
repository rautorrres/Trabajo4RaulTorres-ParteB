/** Modelos de datos de CuentaClara. */
export interface Miembro {
  id: string;
  nombre: string;
}

export interface Grupo {
  id: string;
  nombre: string;
  miembros: Miembro[];
}

/** Estado de un pago: el receptor debe confirmarlo para que cuente en los saldos. */
export type EstadoPago = 'pendiente' | 'confirmado' | 'rechazado';

/** Un movimiento puede ser un gasto compartido o un pago entre integrantes. */
export interface Movimiento {
  id: string;
  grupoId: string;
  tipo: 'gasto' | 'pago';
  descripcion: string;
  monto: number;
  /** Id del integrante que pagó (en un pago, quien paga la deuda). */
  pagadoPor: string;
  /** Gasto: integrantes que se reparten el monto. Pago: un solo receptor. */
  participantes: string[];
  fecha: string; // ISO 8601
  /** Solo pagos. Si no existe se considera confirmado. */
  estado?: EstadoPago;
  /** Foto opcional del comprobante (data URL reducida). */
  foto?: string;
}

/** Transferencia sugerida para dejar los saldos en cero. */
export interface Transferencia {
  desde: string;
  hacia: string;
  monto: number;
}

/** Datos opcionales de la persona usuaria y sus preferencias. */
export interface Perfil {
  nombre: string;
  correo: string;
  /** true si vinculó su cuenta (correo válido guardado). */
  vinculada: boolean;
  avisarPagos: boolean;
  ocultarMontos: boolean;
}

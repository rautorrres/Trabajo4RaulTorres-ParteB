import { TestBed } from '@angular/core/testing';
import { CuentasService, YO } from './cuentas.service';

describe('CuentasService', () => {
  let servicio: CuentasService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({});
    servicio = TestBed.inject(CuentasService);
  });

  it('crea un grupo con "Yo" y sin integrantes repetidos', () => {
    const g = servicio.crearGrupo('Casa', ['Camila', ' camila ', 'Diego', '']);
    expect(g.miembros.map((m) => m.nombre)).toEqual(['Yo', 'Camila', 'Diego']);
    expect(servicio.grupoActivo()?.id).toBe(g.id);
  });

  it('reparte un gasto en partes iguales y calcula el saldo', () => {
    const g = servicio.crearGrupo('Casa', ['Camila', 'Diego']);
    servicio.agregarGasto({ descripcion: 'Super', monto: 30000, pagadoPor: YO, participantes: g.miembros.map((m) => m.id) });
    expect(servicio.saldoNeto()).toBe(20000);
    expect(servicio.saldos().map((s) => s.saldo)).toEqual([20000, -10000, -10000]);
  });

  it('los saldos siempre suman cero, incluso con montos que no se dividen exacto', () => {
    const g = servicio.crearGrupo('Casa', ['Camila', 'Diego']);
    servicio.agregarGasto({ descripcion: 'Pan', monto: 1000, pagadoPor: g.miembros[1].id, participantes: g.miembros.map((m) => m.id) });
    expect(servicio.saldos().reduce((t, s) => t + s.saldo, 0)).toBe(0);
  });

  it('el ejemplo deja el saldo esperado', () => {
    servicio.cargarEjemplo();
    expect(servicio.grupoActivo()?.nombre).toBe('Casa Los Aromos');
    expect(servicio.saldoNeto()).toBe(6075);
  });

  it('guarda y recupera los datos del almacenamiento local', () => {
    servicio.crearGrupo('Viaje', ['Ana']);
    TestBed.flushEffects();
    const crudo = localStorage.getItem('cuentaclara.v1');
    expect(crudo).toContain('Viaje');
  });

  it('sugiere las transferencias mínimas y no repite un pago ya marcado', () => {
    servicio.cargarEjemplo();
    const antes = servicio.sugerencias();
    expect(antes.reduce((t, x) => t + x.monto, 0)).toBe(servicio.saldos().filter((s) => s.saldo > 0).reduce((t, s) => t + s.saldo, 0));
    servicio.marcarPagado(antes[0]);
    expect(servicio.sugerencias().length).toBe(antes.length - 1);
  });

  it('un pago pendiente no cambia los saldos hasta que el receptor lo confirma', () => {
    servicio.cargarEjemplo();
    const g = servicio.grupoActivo()!;
    const diego = g.miembros[2].id;
    const saldoAntes = servicio.saldoNeto();
    servicio.marcarPagado({ desde: diego, hacia: YO, monto: 5000 });
    expect(servicio.pendientes().length).toBe(1);
    expect(servicio.saldoNeto()).toBe(saldoAntes);
    servicio.resolverPago(servicio.pendientes()[0].id, true);
    expect(servicio.pendientes().length).toBe(0);
    expect(servicio.saldoNeto()).toBe(saldoAntes - 5000);
  });

  it('un pago rechazado no cuenta', () => {
    servicio.cargarEjemplo();
    const antes = servicio.saldoNeto();
    servicio.marcarPagado({ desde: servicio.grupoActivo()!.miembros[3].id, hacia: YO, monto: 3000 });
    servicio.resolverPago(servicio.pendientes()[0].id, false);
    expect(servicio.saldoNeto()).toBe(antes);
  });

  it('eliminar un gasto recalcula los saldos', () => {
    const g = servicio.crearGrupo('Casa', ['Camila']);
    servicio.agregarGasto({ descripcion: 'Super', monto: 10000, pagadoPor: YO, participantes: g.miembros.map((m) => m.id) });
    expect(servicio.saldoNeto()).toBe(5000);
    servicio.eliminarGasto(servicio.movimientos()[0].id);
    expect(servicio.saldoNeto()).toBe(0);
  });

  it('el código de invitación permite crear el mismo grupo y rechaza códigos inválidos', () => {
    servicio.crearGrupo('Viaje a Pucón', ['Camila', 'Diego']);
    const codigo = servicio.generarCodigo();
    expect(codigo.startsWith('CC1-')).toBeTrue();
    const unido = servicio.unirsePorCodigo(codigo);
    expect(unido?.nombre).toBe('Viaje a Pucón');
    expect(unido?.miembros.map((m) => m.nombre)).toEqual(['Yo', 'Integrante', 'Camila', 'Diego']);
    expect(servicio.unirsePorCodigo('hola')).toBeNull();
    expect(servicio.unirsePorCodigo('CC1-@@@')).toBeNull();
  });
});

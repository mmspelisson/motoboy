import { DEFAULT_TARIFF, type TariffRecord, type TariffTable } from '@ee/shared';

export interface TariffRepository {
  get(): Promise<TariffRecord>;
  save(table: TariffTable): Promise<TariffRecord>;
}

export class InMemoryTariffRepository implements TariffRepository {
  private current: TariffRecord = structuredClone(DEFAULT_TARIFF);

  async get() {
    return structuredClone(this.current);
  }
  async save(table: TariffTable) {
    this.current = { ...structuredClone(table), updatedAt: new Date().toISOString() };
    return this.get();
  }
}

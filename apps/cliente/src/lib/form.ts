import { ITEM_KINDS, type ItemKind, type OrderDraftInput, type CustomerSession } from '@ee/shared';

/** Estado do formulário (tudo texto, como o usuário digita). Convertido para o rascunho validado por zod. */
export interface FormValues {
  pickupName: string;
  pickupPhone: string;
  pickupStreet: string;
  pickupNumber: string;
  pickupComplement: string;
  returnToPickup: boolean;
  dropoffStreet: string;
  dropoffNumber: string;
  dropoffComplement: string;
  recipientName: string;
  recipientPhone: string;
  recipientEmail: string;
  when: 'now' | 'scheduled';
  deliverBy: string; // datetime-local
  itemKind: ItemKind;
  details: string;
  notes: string;
}

export function initialValues(session?: CustomerSession): FormValues {
  const p = session?.lastPickup;
  return {
    pickupName: p?.name ?? '',
    pickupPhone: session?.phone ?? '',
    pickupStreet: p?.street ?? '',
    pickupNumber: p?.number ?? '',
    pickupComplement: p?.complement ?? '',
    returnToPickup: false,
    dropoffStreet: '',
    dropoffNumber: '',
    dropoffComplement: '',
    recipientName: '',
    recipientPhone: '',
    recipientEmail: '',
    when: 'now',
    deliverBy: '',
    itemKind: ITEM_KINDS[0],
    details: '',
    notes: '',
  };
}

const opt = (s: string) => (s.trim() ? s.trim() : undefined);

export function toDraft(v: FormValues): OrderDraftInput {
  return {
    pickup: { name: v.pickupName, phone: v.pickupPhone, street: v.pickupStreet, number: v.pickupNumber, complement: opt(v.pickupComplement) },
    dropoff: {
      street: v.dropoffStreet,
      number: v.dropoffNumber,
      complement: opt(v.dropoffComplement),
      recipientName: v.recipientName,
      recipientPhone: v.recipientPhone,
      recipientEmail: v.recipientEmail.trim(),
    },
    returnToPickup: v.returnToPickup,
    schedule:
      v.when === 'now'
        ? { mode: 'now' }
        : { mode: 'scheduled', deliverBy: v.deliverBy ? new Date(v.deliverBy).toISOString() : '' },
    itemKind: v.itemKind,
    details: opt(v.details),
    notes: opt(v.notes),
  };
}

/** Caminho do erro no zod ("dropoff.street") → id do campo na tela. */
export const FIELD_IDS: Record<string, string> = {
  'pickup.name': 'pickupName',
  'pickup.phone': 'pickupPhone',
  'pickup.street': 'pickupStreet',
  'pickup.number': 'pickupNumber',
  'dropoff.street': 'dropoffStreet',
  'dropoff.number': 'dropoffNumber',
  'dropoff.recipientName': 'recipientName',
  'dropoff.recipientPhone': 'recipientPhone',
  'dropoff.recipientEmail': 'recipientEmail',
  'schedule.deliverBy': 'deliverBy',
};

export type FieldErrors = Partial<Record<string, string>>;

export function errorsByField(fields: Record<string, string>): FieldErrors {
  const out: FieldErrors = {};
  for (const [path, msg] of Object.entries(fields)) {
    const key = FIELD_IDS[path.replace(/^draft\./, '')];
    if (key) out[key] ??= msg;
  }
  return out;
}

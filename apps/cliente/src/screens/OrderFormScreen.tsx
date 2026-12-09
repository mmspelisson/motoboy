import { ITEM_KINDS, ITEM_KIND_LABEL, formatPhone, orderDraftSchema, type Quote } from '@ee/shared';
import { useState } from 'react';
import { AppBar } from '../components/AppBar';
import { ChipGroup } from '../components/ChipGroup';
import { Spinner } from '../components/Spinner';
import { TextField } from '../components/TextField';
import { api, ApiError } from '../lib/api';
import { FIELD_IDS, errorsByField, toDraft, type FieldErrors, type FormValues } from '../lib/form';

interface Props {
  phone: string;
  values: FormValues;
  onChange: (v: FormValues) => void;
  onQuoted: (q: Quote) => void;
}

const WHEN = [
  { value: 'now', label: 'Agora' },
  { value: 'scheduled', label: 'Agendar' },
] as const;
const ITEMS = ITEM_KINDS.map((k) => ({ value: k, label: ITEM_KIND_LABEL[k] }));

export function OrderFormScreen({ phone, values: v, onChange, onQuoted }: Props) {
  const [errors, setErrors] = useState<FieldErrors>({});
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const set = <K extends keyof FormValues>(key: K) => (value: FormValues[K]) => {
    onChange({ ...v, [key]: value });
    if (errors[key]) setErrors({ ...errors, [key]: undefined });
  };
  const field = (key: keyof FormValues & string) => ({ id: key, value: v[key] as string, onChange: set(key) as (s: string) => void, error: errors[key] });

  const showErrors = (errs: FieldErrors, msg: string) => {
    setErrors(errs);
    setMessage(msg);
    const first = Object.values(FIELD_IDS).find((id) => errs[id]);
    if (first) document.getElementById(first)?.focus();
  };

  async function submit() {
    setMessage('');
    const draft = toDraft(v);
    const parsed = orderDraftSchema.safeParse(draft);
    if (!parsed.success) {
      const fields: Record<string, string> = {};
      for (const i of parsed.error.issues) fields[i.path.join('.')] ??= i.message;
      return showErrors(errorsByField(fields), 'Preencha os campos marcados para calcular o valor.');
    }
    setBusy(true);
    try {
      onQuoted(await api.quote(draft));
    } catch (e) {
      if (e instanceof ApiError && e.body.fields) showErrors(errorsByField(e.body.fields), e.message);
      else setMessage(e instanceof Error ? e.message : 'Não foi possível calcular o valor.');
    } finally {
      setBusy(false);
    }
  }

  const minDate = new Date(Date.now() + 30 * 60_000 - new Date().getTimezoneOffset() * 60_000).toISOString().slice(0, 16);

  return (
    <>
      <AppBar subtitle="Novo pedido" />
      <form
        className="app-body"
        id="order-form"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        <h2>Para onde vamos?</h2>
        <p className="sub">Seu WhatsApp já veio preenchido pela conversa.</p>

        <fieldset>
          <legend><span className="pin a">A</span>Coletar em</legend>
          <TextField label="Nome do local ou de quem envia" autoComplete="organization" {...field('pickupName')} />
          <TextField id="pickupPhone" label="WhatsApp" value={formatPhone(phone)} onChange={() => {}} readOnly />
          <div className="row">
            <TextField label="Rua ou CEP" autoComplete="address-line1" {...field('pickupStreet')} />
            <TextField label="Número" inputMode="numeric" {...field('pickupNumber')} />
          </div>
          <TextField label="Complemento" placeholder="Ex.: loja térrea" {...field('pickupComplement')} />
          <label className="check">
            <input type="checkbox" checked={v.returnToPickup} onChange={(e) => set('returnToPickup')(e.target.checked)} />
            <span>
              <b>O motoboy precisa voltar aqui</b>
              <small>Para trazer maquininha, canhoto ou dinheiro de volta. Tem acréscimo na taxa.</small>
            </span>
          </label>
        </fieldset>

        <fieldset>
          <legend><span className="pin b">B</span>Entregar em</legend>
          <div className="row">
            <TextField label="Rua ou CEP" placeholder="Rua ou CEP" {...field('dropoffStreet')} />
            <TextField label="Número" inputMode="numeric" placeholder="Nº" {...field('dropoffNumber')} />
          </div>
          <TextField label="Complemento" placeholder="Ex.: apto 802, bloco B" {...field('dropoffComplement')} />
          <TextField label="Nome de quem recebe" autoComplete="off" {...field('recipientName')} />
          <TextField label="Telefone de quem recebe" inputMode="tel" placeholder="(45) 9 0000-0000" {...field('recipientPhone')} />
          <TextField label="E-mail de quem recebe (opcional)" type="email" inputMode="email" {...field('recipientEmail')} />
        </fieldset>

        <fieldset>
          <legend>Para quando?</legend>
          <ChipGroup label="Para quando" options={WHEN} value={v.when} onChange={set('when')} />
          {v.when === 'scheduled' && (
            <TextField className="sub-box" label="Entregar até" type="datetime-local" min={minDate} {...field('deliverBy')} />
          )}
        </fieldset>

        <fieldset>
          <legend>O que vai ser levado?</legend>
          <ChipGroup label="O que vai ser levado" options={ITEMS} value={v.itemKind} onChange={set('itemKind')} />
          <TextField className="sub-box" label="Detalhes (opcional)" placeholder="Ex.: 2 sacolas, caixa de remédios" multiline {...field('details')} />
        </fieldset>

        <TextField label="Observações para o motoboy (opcional)" placeholder="Ex.: interfone com defeito, ligar ao chegar" multiline {...field('notes')} />
      </form>
      <footer className="app-foot">
        {message && <p className="msg" role="alert">{message}</p>}
        <button className="btn" type="submit" form="order-form" disabled={busy}>
          {busy ? <><Spinner /> Calculando…</> : 'Calcular valor'}
        </button>
      </footer>
    </>
  );
}

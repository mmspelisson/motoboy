import type { CustomerSession, Quote } from '@ee/shared';
import { useEffect, useState } from 'react';
import { AppBar } from '../components/AppBar';
import { FullScreenMessage, Spinner } from '../components/Spinner';
import { api, ApiError } from '../lib/api';
import { initialValues, type FormValues } from '../lib/form';
import { navigate } from '../lib/router';
import { OrderFormScreen } from './OrderFormScreen';
import { SummaryScreen } from './SummaryScreen';

type State =
  | { kind: 'loading' }
  | { kind: 'no-session'; message: string }
  | { kind: 'form' }
  | { kind: 'summary'; quote: Quote };

/** Fluxo do pedido: formulário → resumo e pagamento → (cria o pedido) → acompanhamento. */
export function OrderFlow() {
  const [state, setState] = useState<State>({ kind: 'loading' });
  const [session, setSession] = useState<CustomerSession>();
  const [values, setValues] = useState<FormValues>(initialValues());

  useEffect(() => {
    api
      .session()
      .then((s) => {
        setSession(s);
        setValues(initialValues(s));
        setState({ kind: 'form' });
      })
      .catch((e: unknown) =>
        setState({
          kind: 'no-session',
          message: e instanceof ApiError && e.status !== 401 ? e.message : 'Para pedir um motoboy, mande uma mensagem para a Entrega Express no WhatsApp. Você recebe o link na hora.',
        }),
      );
  }, []);

  if (state.kind === 'loading')
    return (
      <>
        <AppBar subtitle="Novo pedido" />
        <div className="center-msg"><Spinner /></div>
      </>
    );

  if (state.kind === 'no-session')
    return (
      <>
        <AppBar subtitle="Novo pedido" />
        <FullScreenMessage title="Abra pelo link do WhatsApp" text={state.message} />
      </>
    );

  if (state.kind === 'summary')
    return (
      <SummaryScreen
        values={values}
        quote={state.quote}
        onEdit={() => setState({ kind: 'form' })}
        onExpired={() => setState({ kind: 'form' })}
        onPlaced={(order) => navigate(`/acompanhar/${order.token}`)}
      />
    );

  return (
    <OrderFormScreen
      phone={session?.phone ?? ''}
      values={values}
      onChange={setValues}
      onQuoted={(quote) => setState({ kind: 'summary', quote })}
    />
  );
}

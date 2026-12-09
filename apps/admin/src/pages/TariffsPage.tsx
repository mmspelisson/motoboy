import { calculatePrice, formatBRL, formatKm, type TariffTable } from '@ee/shared';
import { useEffect, useMemo, useState } from 'react';
import { MoneyInput, NumberInput } from '../components/MoneyInput';
import { Switch } from '../components/Switch';
import { useToast } from '../components/Toast';
import { api, ApiError } from '../lib/api';

export function TariffsPage({ onUnauthorized }: { onUnauthorized: () => void }) {
  const toast = useToast();
  const [saved, setSaved] = useState<TariffTable>();
  const [t, setT] = useState<TariffTable>();
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api
      .tariff()
      .then(({ updatedAt: _u, ...table }) => {
        setSaved(table);
        setT(table);
      })
      .catch((e: unknown) => (e instanceof ApiError && e.status === 401 ? onUnauthorized() : toast('Falha ao carregar a tabela')));
  }, [onUnauthorized, toast]);

  const dirty = useMemo(() => JSON.stringify(t) !== JSON.stringify(saved), [t, saved]);
  if (!t) return <p className="empty">Carregando…</p>;

  const patch = (fn: (draft: TariffTable) => void) =>
    setT((cur) => {
      const next = structuredClone(cur!);
      fn(next);
      return next;
    });

  async function save() {
    setBusy(true);
    try {
      const { updatedAt: _u, ...table } = await api.saveTariff(t!);
      setSaved(table);
      setT(table);
      toast('Tabela salva. Os próximos pedidos já usam os novos valores.');
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Falha ao salvar');
    } finally {
      setBusy(false);
    }
  }

  const s = t.surcharges;

  return (
    <section aria-labelledby="h-tax">
      <div className="head">
        <div>
          <h1 id="h-tax">Taxas</h1>
          <p>O PWA usa esta tabela para calcular o valor de cada pedido. As alterações valem para os próximos pedidos.</p>
        </div>
      </div>
      <div className="grid2">
        <div className="card">
          <div className="sec">
            <h3>Como calcular o valor da corrida</h3>
            <p className="hint">Escolha uma forma de cobrança pela distância entre a coleta e a entrega.</p>
            <div className="chips modes" role="radiogroup" aria-label="Forma de cálculo">
              <button type="button" role="radio" className="chip" aria-checked={t.mode === 'per_km'} onClick={() => patch((d) => void (d.mode = 'per_km'))}>Base + valor por km</button>
              <button type="button" role="radio" className="chip" aria-checked={t.mode === 'bands'} onClick={() => patch((d) => void (d.mode = 'bands'))}>Por faixa de distância</button>
            </div>
            {t.mode === 'per_km' ? (
              <div className="fields">
                <div><label htmlFor="tBase">Valor de saída</label><MoneyInput id="tBase" cents={t.perKm.baseCents} onChange={(v) => patch((d) => void (d.perKm.baseCents = v))} /></div>
                <div><label htmlFor="tKm">Valor por km</label><MoneyInput id="tKm" cents={t.perKm.perKmCents} onChange={(v) => patch((d) => void (d.perKm.perKmCents = v))} /></div>
                <div><label htmlFor="tMin">Valor mínimo</label><MoneyInput id="tMin" cents={t.perKm.minimumCents} onChange={(v) => patch((d) => void (d.perKm.minimumCents = v))} /></div>
              </div>
            ) : (
              <div>
                <table className="ftable">
                  <thead><tr><th>Até</th><th>Valor</th><th /></tr></thead>
                  <tbody>
                    {t.bands.map((b, i) => (
                      <tr key={i}>
                        <td><NumberInput label={`Até quantos km, faixa ${i + 1}`} value={b.upToKm} suffix="km" onChange={(v) => patch((d) => void (d.bands[i]!.upToKm = v))} /></td>
                        <td><MoneyInput label={`Valor da faixa ${i + 1}`} cents={b.priceCents} onChange={(v) => patch((d) => void (d.bands[i]!.priceCents = v))} /></td>
                        <td><button type="button" className="rm" aria-label={`Remover faixa ${i + 1}`} onClick={() => patch((d) => void d.bands.splice(i, 1))}>×</button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <button
                  type="button"
                  className="add"
                  onClick={() => patch((d) => { const last = d.bands.at(-1) ?? { upToKm: 0, priceCents: 0 }; d.bands.push({ upToKm: last.upToKm + 5, priceCents: last.priceCents + 500 }); })}
                >
                  + Adicionar faixa
                </button>
                <p className="hint" style={{ margin: '12px 0 6px' }}>Acima da última faixa, soma o valor por km excedente:</p>
                <div style={{ maxWidth: 160 }}><MoneyInput label="Valor por km excedente" cents={t.extraPerKmCents} onChange={(v) => patch((d) => void (d.extraPerKmCents = v))} /></div>
              </div>
            )}
          </div>

          <div className="sec">
            <h3>Acréscimos</h3>
            <p className="hint">Somados por cima do valor da corrida quando a condição acontece.</p>
            <div className="toggle">
              <Switch label="Ativar acréscimo de retorno" checked={s.returnToPickup.enabled} onChange={(v) => patch((d) => void (d.surcharges.returnToPickup.enabled = v))} />
              <div className="txt"><b>Retorno ao ponto de coleta</b><small>Quando o cliente marca que o motoboy precisa voltar.</small></div>
              <div className="w"><NumberInput label="Percentual de retorno" value={s.returnToPickup.percent} suffix="%" onChange={(v) => patch((d) => void (d.surcharges.returnToPickup.percent = v))} /></div>
            </div>
            <div className="toggle">
              <Switch label="Ativar adicional noturno" checked={s.night.enabled} onChange={(v) => patch((d) => void (d.surcharges.night.enabled = v))} />
              <div className="txt">
                <b>Adicional noturno</b>
                <small>
                  Pedidos entre <input className="time" type="time" aria-label="Início" value={s.night.start} onChange={(e) => patch((d) => void (d.surcharges.night.start = e.target.value))} /> e{' '}
                  <input className="time" type="time" aria-label="Fim" value={s.night.end} onChange={(e) => patch((d) => void (d.surcharges.night.end = e.target.value))} />.
                </small>
              </div>
              <div className="w"><NumberInput label="Percentual noturno" value={s.night.percent} suffix="%" onChange={(v) => patch((d) => void (d.surcharges.night.percent = v))} /></div>
            </div>
            <div className="toggle">
              <Switch label="Ativar adicional de chuva" checked={s.rain.enabled} onChange={(v) => patch((d) => void (d.surcharges.rain.enabled = v))} />
              <div className="txt"><b>Adicional de chuva</b><small>Ligue quando começar a chover e salve. Fica ativo até alguém desligar.</small></div>
              <div className="w"><MoneyInput label="Valor do adicional de chuva" cents={s.rain.amountCents} onChange={(v) => patch((d) => void (d.surcharges.rain.amountCents = v))} /></div>
            </div>
            <div className="toggle">
              <Switch label="Ativar taxa para pagamento em dinheiro" checked={s.cash.enabled} onChange={(v) => patch((d) => void (d.surcharges.cash.enabled = v))} />
              <div className="txt"><b>Pagamento em dinheiro</b><small>Valor extra para quem não paga por Pix.</small></div>
              <div className="w"><MoneyInput label="Valor extra para dinheiro" cents={s.cash.amountCents} onChange={(v) => patch((d) => void (d.surcharges.cash.amountCents = v))} /></div>
            </div>
          </div>

          <div className="sec">
            <h3>Área atendida</h3>
            <p className="hint">Pedidos acima desta distância são recusados no PWA, com a mensagem para chamar no WhatsApp.</p>
            <div className="fields">
              <div><label htmlFor="tMax">Distância máxima</label><NumberInput id="tMax" value={t.maxDistanceKm} suffix="km" onChange={(v) => patch((d) => void (d.maxDistanceKm = v))} /></div>
            </div>
          </div>
        </div>

        <div>
          <Simulator table={t} dirty={dirty} busy={busy} onSave={() => void save()} />
          <p className="note">A taxa que o motoboy recebe continua configurada no Foody (Taxa do entregador). Aqui fica só o que o cliente paga à Entrega Express.</p>
        </div>
      </div>
    </section>
  );
}

function Simulator({ table, dirty, busy, onSave }: { table: TariffTable; dirty: boolean; busy: boolean; onSave: () => void }) {
  const [km, setKm] = useState(6);
  const [ret, setRet] = useState(false);
  const [night, setNight] = useState(false);
  const [cash, setCash] = useState(false);
  const r = calculatePrice(table, { distanceKm: km, returnToPickup: ret, night, cash });

  return (
    <div className="card sim">
      <h3>Simular um pedido</h3>
      <p className="hint">Mesma regra que a API usa para cobrar o cliente.</p>
      <label htmlFor="sKm">Distância: <span className="kmval num">{formatKm(km)}</span></label>
      <input type="range" className="range" id="sKm" min={0.5} max={30} step={0.5} value={km} onChange={(e) => setKm(Number(e.target.value))} />
      <div className="checks">
        <label><input type="checkbox" checked={ret} onChange={(e) => setRet(e.target.checked)} />Com retorno</label>
        <label><input type="checkbox" checked={night} onChange={(e) => setNight(e.target.checked)} />Pedido no horário noturno</label>
        <label><input type="checkbox" checked={cash} onChange={(e) => setCash(e.target.checked)} />Pagamento em dinheiro</label>
      </div>
      <div className="bd">
        {r.ok ? (
          r.price.lines.map((l) => <p key={l.label}><span>{l.label}</span><span className="num">{formatBRL(l.amountCents)}</span></p>)
        ) : (
          <p className="bad">Fora da área atendida. O PWA pede para o cliente chamar no WhatsApp.</p>
        )}
      </div>
      <div className="total"><span>Cliente paga</span><b className="num">{r.ok ? formatBRL(r.price.totalCents) : '–'}</b></div>
      <div className="savebar">
        <small>{dirty ? 'Alterações não salvas' : ''}</small>
        <button type="button" className="btn" disabled={!dirty || busy} onClick={onSave}>{busy ? 'Salvando…' : 'Salvar tabela'}</button>
      </div>
    </div>
  );
}

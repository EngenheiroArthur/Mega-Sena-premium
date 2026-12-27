// Minhas apostas: guarda a montagem (dezenas, painel, fechamento, força) e os jogos, neste aparelho.
import { useState } from 'react';
import { apagarAposta, lerApostas, LIMITE_APOSTAS, salvarAposta, type ApostaSalva } from '../aposta';

type Atual = Omit<ApostaSalva, 'nome' | 'quando'>;

export function MinhasApostas({ atual, carregar, premium, irConta }: { atual: Atual; carregar: (a: ApostaSalva) => void; premium: boolean; irConta: () => void }) {
  const [lista, setLista] = useState(lerApostas);
  const [nome, setNome] = useState('');
  const [aviso, setAviso] = useState('');
  const marcadas = atual.cartao.filter((e) => e === 1 || e === 2).length;
  const limite = premium ? LIMITE_APOSTAS.premium : LIMITE_APOSTAS.gratis;
  const [cheio, setCheio] = useState(false);
  const salvar = () => {
    const n = nome.trim() || `Aposta de ${new Date().toLocaleDateString('pt-BR')}`;
    const r = salvarAposta({ ...atual, nome: n, quando: new Date().toISOString() }, limite);
    if (r === 'limite') { setCheio(true); setAviso(''); return; }
    setCheio(false);
    const qtd = atual.jogos?.length ?? 0;
    setAviso(r ?? `"${n}" guardada neste aparelho${qtd ? ` com ${qtd.toLocaleString('pt-BR')} ${qtd === 1 ? 'jogo' : 'jogos'}` : ''}.`);
    setNome(''); setLista(lerApostas());
  };
  return (
    <div className="card minhas">
      <h2 className="passo">💾 Minhas apostas</h2>
      <div className="row">
        <input value={nome} onChange={(e) => setNome(e.target.value)} maxLength={40} placeholder="Nome, ex.: Bolão de sexta" aria-label="Nome da aposta" />
        <button className="btn" onClick={salvar} disabled={marcadas < 6}>Guardar</button>
      </div>
      {marcadas < 6 && <small className="aviso">Escolha pelo menos 6 dezenas para guardar.</small>}
      <small className="aviso">Você guarda até {limite} {limite === 1 ? 'aposta' : 'apostas'} {premium ? 'no Premium' : 'no plano grátis'} ({lista.length} de {limite} em uso), cada uma com quantos jogos quiser. Guardar com o mesmo nome substitui a anterior.</small>
      {cheio && <p className="alerta">{premium ? `Você já tem ${lista.length} apostas guardadas, o máximo do Premium.` : 'No plano grátis você guarda 1 aposta.'} Apague uma abaixo ou guarde com o mesmo nome para substituir.{!premium && <> <button className="btn alt" onClick={irConta}>Ver o Premium (até {LIMITE_APOSTAS.premium})</button></>}</p>}
      {aviso && <p className="aviso">{aviso}</p>}
      {lista.length > 0 && <ul className="lista-apostas">{lista.map((a) => {
        const fx = a.cartao.filter((e) => e === 1).length, tot = a.cartao.filter((e) => e === 1 || e === 2).length;
        return (
          <li key={a.nome}>
            <div><b>{a.nome}</b><small>{tot} dezenas · {fx} fixas · {a.matriz === 'sena' ? 'completo' : `reduzido (${a.matriz})`}{a.jogos ? ` · ${a.jogos.length.toLocaleString('pt-BR')} jogos` : ''} · {new Date(a.quando).toLocaleDateString('pt-BR')}</small></div>
            <button className="btn alt" onClick={() => carregar(a)}>Abrir</button>
            <button className="link" onClick={() => { apagarAposta(a.nome); setLista(lerApostas()); setCheio(false); }}>Apagar</button>
          </li>
        );
      })}</ul>}
      <small className="aviso">Suas apostas ficam salvas neste celular ou computador. Se você limpar o navegador, elas serão excluídas também, e em outro aparelho elas não aparecerão.</small>
    </div>
  );
}

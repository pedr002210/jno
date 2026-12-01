import { useCatalogo } from '../catalog/CatalogoContexto';
import { EMPRESA } from '../config/empresa';
import { linkWhatsApp } from '../whatsapp/mensagem';
import { ImagemLogo } from './Logo';

const link = 'inline-flex min-h-11 items-center text-white/90 underline-offset-4 hover:text-laranja hover:underline md:min-h-8';

export function Rodape() {
  const catalogo = useCatalogo();
  const atualizado =
    catalogo.estado === 'pronto' && catalogo.catalogo.geradoEm
      ? new Date(catalogo.catalogo.geradoEm).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' })
      : null;

  return (
    <footer className="sobre-preto bg-preto text-[15px] text-preto-texto" data-testid="rodape">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-2 lg:grid-cols-[1.3fr_1fr_1fr_1fr]">
        <div>
          <ImagemLogo variante="claro" className="h-20 w-auto" />
          <p className="mt-4 text-lg font-extrabold tracking-tight text-white">{EMPRESA.nome}</p>
          <p className="mt-1 max-w-xs leading-relaxed">{EMPRESA.descricaoCurta} em São Paulo.</p>
        </div>

        <div>
          <h2 className="font-bold text-white">Endereço</h2>
          <address className="mt-3 not-italic leading-relaxed">
            {EMPRESA.endereco.linha1}
            <br />
            {EMPRESA.endereco.linha2}
            <br />
            CEP {EMPRESA.endereco.cep}
          </address>
          <p className="mt-2 text-sm">{EMPRESA.endereco.referencia}</p>
          <a href={EMPRESA.mapsUrl} target="_blank" rel="noopener noreferrer" className={`mt-1 ${link}`}>
            Ver no mapa
          </a>
        </div>

        <div>
          <h2 className="font-bold text-white">Contato</h2>
          <ul className="mt-2 space-y-0.5">
            <li>
              Telefone:{' '}
              <a href={EMPRESA.telefone.link} className={`tabular-nums ${link}`}>
                {EMPRESA.telefone.exibicao}
              </a>
            </li>
            <li>
              WhatsApp:{' '}
              <a href={linkWhatsApp(EMPRESA.whatsapp.numero)} target="_blank" rel="noopener noreferrer" className={`tabular-nums ${link}`}>
                {EMPRESA.whatsapp.exibicao}
              </a>
            </li>
            <li>{EMPRESA.horario}</li>
          </ul>
        </div>

        <div>
          <h2 className="font-bold text-white">Links</h2>
          <ul className="mt-2 space-y-0.5">
            <li>
              <a href="#/catalogo" className={link}>
                Catálogo de peças
              </a>
            </li>
            <li>
              <a href={EMPRESA.avaliacoesGoogle.url} target="_blank" rel="noopener noreferrer" className={link}>
                {EMPRESA.avaliacoesGoogle.quantidade} avaliações no Google
              </a>
            </li>
            <li>
              <a href={EMPRESA.site.url} target="_blank" rel="noopener noreferrer" className={link}>
                {EMPRESA.site.exibicao}
              </a>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-5 text-sm sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>
            © {new Date().getFullYear()} {EMPRESA.nome}. Todos os direitos reservados.
          </p>
          {atualizado && <p>Catálogo atualizado em {atualizado}</p>}
        </div>
      </div>
    </footer>
  );
}

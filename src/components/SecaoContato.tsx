import type { ReactNode } from 'react';
import { LuClock, LuExternalLink, LuGlobe, LuMapPin, LuMessageCircle, LuPhone, LuStar } from 'react-icons/lu';
import { EMPRESA } from '../config/empresa';
import { linkWhatsApp } from '../whatsapp/mensagem';

function Item({ icone, titulo, children }: { icone: ReactNode; titulo: string; children: ReactNode }) {
  return (
    <div className="flex gap-4 py-4 first:pt-0 last:pb-0">
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-destaque-claro text-destaque" aria-hidden="true">
        {icone}
      </span>
      <div className="min-w-0">
        <h3 className="text-[13px] font-medium text-cinza">{titulo}</h3>
        <div className="mt-0.5 text-[15px] text-grafite">{children}</div>
      </div>
    </div>
  );
}

const botao = 'pressiona inline-flex h-11 items-center justify-center gap-2 rounded-xl px-4 font-bold';
const secundario = `${botao} border border-linha-forte bg-white text-grafite hover:border-grafite`;

/** Endereço, telefone, WhatsApp, horário e avaliações. Usada na página inicial e em Contato. */
export function SecaoContato({ comoTitulo = 'h2' }: { comoTitulo?: 'h1' | 'h2' }) {
  const Titulo = comoTitulo;
  return (
    <section aria-labelledby="titulo-contato" className="mx-auto max-w-7xl px-4 py-14 sm:px-6" id="contato">
      <div className="grid gap-10 lg:grid-cols-12 lg:gap-x-6">
        <div className="lg:col-span-5">
          <Titulo id="titulo-contato" className="text-3xl font-extrabold tracking-tight text-grafite sm:text-4xl">
            Fale com a Districell
          </Titulo>
          <p className="mt-3 max-w-md text-[17px] leading-relaxed text-ardosia">
            Tire dúvidas sobre uma peça, confirme a disponibilidade ou passe na loja.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <a
              href={linkWhatsApp(EMPRESA.whatsapp.numero, `Olá! Vim pelo site da ${EMPRESA.nome}.`)}
              target="_blank"
              rel="noopener noreferrer"
              data-testid="contato-whatsapp"
              className={`${botao} bg-whats text-white hover:bg-whats-escuro`}
            >
              <LuMessageCircle className="h-5 w-5" aria-hidden="true" />
              Conversar no WhatsApp
            </a>
            <a href={EMPRESA.telefone.link} data-testid="contato-ligar" className={secundario}>
              <LuPhone className="h-5 w-5" aria-hidden="true" />
              Ligar
            </a>
            <a
              href={EMPRESA.mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              data-testid="contato-mapa"
              className={secundario}
            >
              <LuMapPin className="h-5 w-5" aria-hidden="true" />
              Abrir no Google Maps
            </a>
          </div>
        </div>

        <div className="divide-y divide-linha rounded-2xl border border-linha bg-white p-5 sm:p-6 lg:col-span-6 lg:col-start-7">
          <Item icone={<LuMapPin className="h-5 w-5" />} titulo="Endereço">
            <address className="not-italic">
              {EMPRESA.endereco.linha1}
              <br />
              {EMPRESA.endereco.linha2}, CEP {EMPRESA.endereco.cep}
            </address>
            <p className="mt-1 text-sm text-cinza">{EMPRESA.endereco.referencia}</p>
          </Item>
          <Item icone={<LuPhone className="h-5 w-5" />} titulo="Telefone e WhatsApp">
            <a href={EMPRESA.telefone.link} className="inline-flex min-h-11 items-center font-medium tabular-nums text-destaque underline-offset-4 hover:underline md:min-h-0">
              {EMPRESA.telefone.exibicao}
            </a>
          </Item>
          <Item icone={<LuClock className="h-5 w-5" />} titulo="Horário informado">
            {EMPRESA.horario}
          </Item>
          <Item icone={<LuStar className="h-5 w-5" />} titulo="Avaliações no Google">
            <a
              href={EMPRESA.avaliacoesGoogle.url}
              target="_blank"
              rel="noopener noreferrer"
              data-testid="contato-avaliacoes"
              className="inline-flex min-h-11 items-center gap-1.5 font-medium text-destaque underline-offset-4 hover:underline md:min-h-0"
            >
              Ver as {EMPRESA.avaliacoesGoogle.quantidade} avaliações no Google
              <LuExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </Item>
          <Item icone={<LuGlobe className="h-5 w-5" />} titulo="Site oficial">
            <a
              href={EMPRESA.site.url}
              target="_blank"
              rel="noopener noreferrer"
              data-testid="contato-site"
              className="inline-flex min-h-11 items-center font-medium text-destaque underline-offset-4 hover:underline md:min-h-0"
            >
              {EMPRESA.site.exibicao}
            </a>
          </Item>
        </div>
      </div>
    </section>
  );
}

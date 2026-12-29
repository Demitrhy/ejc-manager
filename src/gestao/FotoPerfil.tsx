import { useRef, useState } from "react";
import { Camera, Check, UserRound } from "lucide-react";
import { avatares, ladoFoto, limiteFoto, prefixoFoto } from "../../shared/gestao";
import type { Cadastro } from "../../shared/gestao";
import "./perfil.css";

const descricoes = [
  "Tiara e camiseta coral", "Cabelo curto e camiseta verde", "Cachos e óculos redondos",
  "Óculos e camiseta amarela", "Coque e franja", "Barba e camiseta azul",
];

type ImagemProps = {
  valor: Cadastro["perfil"];
  nome: string;
  id?: string;
  versao?: string;
};

export function ImagemPerfil({ valor, nome, id, versao }: ImagemProps) {
  const [indisponivel, marcar] = useState("");
  const indice = avatares.findIndex((item) => item === valor);
  const foto = valor === "foto" && id
    ? "/api/gestao/jovens/" + encodeURIComponent(id) + "/foto?v=" + encodeURIComponent(versao ?? "")
    : valor?.startsWith(prefixoFoto) ? valor : "";
  const partes = nome.trim().split(/\s+/);
  const iniciais = (partes[0]?.[0] ?? "") + (partes.length > 1 ? partes.at(-1)?.[0] ?? "" : "");

  return <span className="imagem-perfil" aria-hidden="true">
    {indice >= 0 ? <span className="avatar-ejc" style={{
      backgroundPosition: (indice % 3) * 50 + "% " + Math.floor(indice / 3) * 100 + "%",
    }}/> : foto && foto !== indisponivel
      ? <img src={foto} alt="" loading="lazy" decoding="async" onError={() => marcar(foto)}/>
      : iniciais.toLocaleUpperCase("pt-BR") || <UserRound size={36}/>}
  </span>;
}

async function prepararFoto(arquivo: File) {
  if (!["image/jpeg", "image/png", "image/webp"].includes(arquivo.type)) {
    throw new Error("Escolha uma foto JPG, PNG ou WebP.");
  }
  if (!arquivo.size || arquivo.size > 10 * 1024 * 1024) {
    throw new Error("Escolha uma foto de até 10 MB.");
  }
  const imagem = await createImageBitmap(arquivo, { imageOrientation: "from-image" });
  try {
    const tela = document.createElement("canvas");
    tela.width = tela.height = ladoFoto;
    const ctx = tela.getContext("2d");
    if (!ctx) throw new Error("Não foi possível preparar a foto neste navegador.");
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, ladoFoto, ladoFoto);
    const lado = Math.min(imagem.width, imagem.height);
    const x = (imagem.width - lado) / 2;
    const y = (imagem.height - lado) / 2;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(imagem, x, y, lado, lado, 0, 0, ladoFoto, ladoFoto);
    for (const qualidade of [0.85, 0.72, 0.55, 0.4]) {
      const uri = tela.toDataURL("image/jpeg", qualidade);
      if (uri.startsWith(prefixoFoto) && (uri.length - prefixoFoto.length) * 3 / 4 <= limiteFoto) return uri;
    }
    throw new Error("A foto ficou muito grande. Escolha outra imagem.");
  } finally {
    imagem.close();
  }
}

type EditorProps = {
  valor: Cadastro["perfil"];
  nome: string;
  mudar: (perfil: string | null) => void;
  processando: boolean;
  processar: (valor: boolean) => void;
};

export function EscolhaPerfil({ valor, nome, mudar, processando, processar }: EditorProps) {
  const arquivo = useRef<HTMLInputElement>(null);
  const [erro, setErro] = useState("");
  const comFoto = valor?.startsWith(prefixoFoto);

  function escolher(perfil: string | null) {
    setErro("");
    mudar(perfil);
  }

  async function carregar(item: File) {
    setErro("");
    processar(true);
    try {
      escolher(await prepararFoto(item));
    } catch (e) {
      setErro(e instanceof Error && e.name === "Error" ? e.message : "Não conseguimos abrir esta imagem. Escolha outra foto.");
    } finally {
      processar(false);
    }
  }

  return <fieldset className="inteiro escolha-perfil" aria-label="Imagem de perfil" aria-busy={processando} disabled={processando}>
    <div className="previa-perfil">
      <ImagemPerfil valor={valor} nome={nome} />
      <div>
        <div className="titulo-perfil">Foto de perfil <small>Opcional</small></div>
        <div className="acoes-perfil">
          <input type="file" ref={arquivo} hidden accept="image/jpeg,image/png,image/webp"
            aria-label="Selecionar foto de perfil" onChange={(e) => {
              const item = e.target.files?.[0];
              e.target.value = "";
              if (item) void carregar(item);
            }} />
          <button type="button" className="secundario" onClick={() => arquivo.current?.click()}>
            <Camera size={16} />{processando ? "Preparando…" : comFoto ? "Trocar foto" : "Enviar foto"}
          </button>
          {valor && <button type="button" className="link" onClick={() => escolher(null)}>Remover</button>}
        </div>
        <small className="ajuda">JPG, PNG ou WebP de até 10 MB</small>
      </div>
    </div>
    <div className="selecao-avatar" role="group" aria-label="Avatares">
      <span>Ou escolha um avatar</span>
      <div className="opcoes-avatar">
        {avatares.map((opcao, i) => <button type="button" key={opcao} title={descricoes[i]}
          aria-label={"Avatar " + (i + 1) + " · " + descricoes[i]} aria-pressed={valor === opcao}
          onClick={() => escolher(opcao)}>
          <ImagemPerfil valor={opcao} nome="" />
          {valor === opcao && <Check aria-hidden size={16} strokeWidth={3} />}
        </button>)}
      </div>
    </div>
    {erro && <p className="erro" role="alert">{erro}</p>}
  </fieldset>;
}

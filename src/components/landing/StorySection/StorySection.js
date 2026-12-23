import Reveal from "../Reveal/Reveal";
import StepsCarousel from "../StepsCarousel/StepsCarousel";
import StoryStep from "../StoryStep/StoryStep";
import shared from "../shared.module.css";

const STEPS = [
  {
    title: "Escreva o que precisa ser feito",
    text: "Dê um título e o card já existe. Descrição, prioridade e prazo entram quando você souber.",
    image: {
      desktop: { src: "/landing/card-descricao-1280.webp", width: 2016, height: 1104 },
      mobile: { src: "/landing/card-descricao-360.webp", width: 720, height: 1252 },
      alt: "Card aberto com título, descrição, coluna, prioridade alta e prazo de 18 de dezembro",
    },
  },
  {
    title: "Divida em passos menores",
    text: "O checklist mostra quanto falta. Marque um item e a barra avança na hora.",
    image: {
      desktop: { src: "/landing/card-checklists-1280.webp", width: 2016, height: 1104 },
      mobile: { src: "/landing/card-checklists-360.webp", width: 720, height: 1472 },
      alt: "Checklist Formas de pagamento com 2 de 5 itens marcados",
    },
  },
  {
    title: "Guarde o que você fez",
    text: "Anexe prints e escreva comentários. Quando a dúvida voltar, a resposta está no mesmo lugar.",
    image: {
      desktop: { src: "/landing/card-imagens-1280.webp", width: 2016, height: 1104 },
      mobile: { src: "/landing/card-imagens-360.webp", width: 720, height: 1338 },
      alt: "Card com três prints anexados: checkout no celular, QR code do Pix e tabela de pedidos",
    },
  },
];

// No celular (carrossel), a seção aparece de uma vez. Em telas maiores, o título e
// cada passo aparecem por conta própria.
export default function StorySection() {
  return (
    <Reveal
      id="card"
      on="phone"
      className={`${shared.wrap} ${shared.anchor} ${shared.section}`}
    >
      <Reveal as="div" on="wide" className={shared.head}>
        <h2 className={shared.title}>Tudo sobre a tarefa fica no card</h2>
        <p className={shared.lead}>
          Veja um exemplo: a página de checkout de uma loja de cursos.
        </p>
      </Reveal>
      <StepsCarousel titles={STEPS.map(({ title }) => title)}>
        {STEPS.map((step) => (
          <StoryStep key={step.title} {...step} />
        ))}
        <StoryStep {...STEPS[0]} copy />
      </StepsCarousel>
    </Reveal>
  );
}

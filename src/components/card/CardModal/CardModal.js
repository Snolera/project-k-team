"use client";

import { useEffect, useEffectEvent, useId, useRef, useState } from "react";
import { Dialog } from "radix-ui";
import Button from "@/components/ui/Button/Button";
import IconButton from "@/components/ui/IconButton/IconButton";
import { ArchiveIcon, CloseIcon } from "@/components/ui/icons";
import TextArea from "@/components/ui/TextArea/TextArea";
import TextField from "@/components/ui/TextField/TextField";
import { ToastOutlet, useToast } from "@/components/ui/Toast/Toast";
import { useAutosave } from "@/hooks/useAutosave";
import {
  CARD_DESCRIPTION_MAX,
  CARD_TITLE_MAX,
  cardChanges,
  EMPTY_CARD,
  toDraft,
} from "@/lib/cards";
import { countDone } from "@/lib/checklists";
import { fitTextArea } from "@/lib/fitTextArea";
import { followKeyboard } from "@/lib/followKeyboard";
import CardComplete from "../CardComplete/CardComplete";
import CardDetails from "../CardDetails/CardDetails";
import CardSteps from "../CardSteps/CardSteps";
import CardViewPicker from "../CardViewPicker/CardViewPicker";
import CharCounter from "../CharCounter/CharCounter";
import Checklists from "../Checklists/Checklists";
import Comments from "../Comments/Comments";
import ImageGallery from "../ImageGallery/ImageGallery";
import SaveStatus from "../SaveStatus/SaveStatus";
import { createCardSaver } from "./saveCard";
import styles from "./CardModal.module.css";

const STEPS = ["Descrição", "Detalhes", "Checklists", "Imagens", "Comentários"];
const [DESCRIPTION, DETAILS, CHECKLISTS, IMAGES, COMMENTS] = STEPS.keys();

async function saveAfterClose({ title, flush, showToast }) {
  const result = await flush();
  if (result.ok) return;
  showToast({
    kind: "error",
    message: `O card "${title}" não foi salvo. ${result.error}`,
    action: result.canRetry
      ? { label: "Tentar de novo", onClick: () => saveAfterClose({ title, flush, showToast }) }
      : undefined,
  });
}

// Card aberto. Com `card`, edita; sem ele, cria na coluna `columnId`. O que está
// digitado vive aqui até ser salvo: o quadro que chega do servidor não mexe nos campos.
// parts: checklists, imagens e comentários do card (useCardParts).
// failure: { message, retry } de mover ou concluir, que não passam pelo salvamento automático.
export default function CardModal({
  boardId,
  columnId,
  card,
  parts,
  failure,
  onComplete,
  onArchive,
  onCreated,
  onClose,
  onCloseAutoFocus,
}) {
  const [cardId, setCardId] = useState(card?.id ?? null);
  const [save] = useState(() =>
    createCardSaver({ boardId, columnId, cardId: card?.id, onCreated: setCardId }),
  );
  const { draft, status, change, flush, hasChanges } = useAutosave({
    initial: card ? toDraft(card) : EMPTY_CARD,
    getChanges: cardChanges,
    save,
  });
  const [step, setStep] = useState(0);
  const [titleTouched, setTitleTouched] = useState(false);
  const showToast = useToast();
  const counterId = useId();
  const titleRef = useRef(null);
  const contentRef = useRef(null);
  const gridRef = useRef(null);

  const exists = cardId !== null;
  const title = draft.title.trim();
  const locked = !exists || title === "";
  const items = parts.checklists.flatMap((checklist) => checklist.items);
  const titleError = titleTouched && !title ? "Digite o título do card" : undefined;

  const announceCreated = useEffectEvent((id) => onCreated(id));
  useEffect(() => {
    if (cardId) announceCreated(cardId);
  }, [cardId]);

  // Ao fechar (X, Esc ou Voltar do navegador) envia o que ainda não foi. A tela já
  // saiu, então uma falha aparece no aviso do quadro, que permite repetir o envio.
  const leave = useEffectEvent(() => {
    if (hasChanges()) saveAfterClose({ title: title || card?.title, flush, showToast });
  });
  useEffect(() => () => leave(), []);

  // Ao sair de um campo, salva sem esperar os 500ms. Depois de uma falha, não: o alerta
  // sumiria no meio do clique e os botões mudariam de lugar debaixo do mouse.
  function commit() {
    if (status.kind !== "error") flush();
  }

  // Card arquivado não aceita mais edição: o que foi digitado precisa ser salvo antes.
  // Se falhar, a janela continua aberta, com o erro e o texto.
  const archiving = useRef(false);
  async function archive() {
    if (archiving.current) return;
    archiving.current = true;
    const result = await flush();
    archiving.current = false;
    if (result.ok) onArchive({ ...card, title: title || card.title });
  }

  function goTo(next) {
    setStep(next);
    // Espera a parte nova aparecer: elemento escondido não recebe foco.
    // preventScroll: o foco rolaria uma parte comprida e cortaria o começo dela.
    requestAnimationFrame(() => {
      const grid = gridRef.current;
      if (!grid) return;
      grid.parentElement.scrollTop = 0;
      grid.children[next].focus({ preventScroll: true });
    });
  }

  return (
    <Dialog.Root open onOpenChange={onClose}>
      <Dialog.Portal>
        <Dialog.Overlay ref={followKeyboard} className={styles.scrim}>
          <Dialog.Content
            ref={contentRef}
            className={styles.modal}
            // O Radix só esconde o resto da página do leitor de tela, sem este atributo.
            aria-modal="true"
            aria-describedby={undefined}
            onOpenAutoFocus={(event) => {
              // Card novo: cursor no título. Card existente: o foco fica na janela,
              // para não abrir o teclado do celular em quem só quer ler.
              event.preventDefault();
              (card ? contentRef : titleRef).current?.focus();
            }}
            onCloseAutoFocus={onCloseAutoFocus}
            // Esc num campo de item ou na edição de um comentário cancela só a edição.
            onEscapeKeyDown={(event) => {
              if (event.target.closest?.("[data-local-escape]")) event.preventDefault();
            }}
          >
            <Dialog.Title className="visually-hidden">{title || "Card novo"}</Dialog.Title>

            <div className={styles.bar}>
              <SaveStatus status={status} exists={exists} />
              <span className={styles.stepCount}>
                {step + 1} de {STEPS.length}
              </span>
              <Dialog.Close asChild>
                <IconButton label="Fechar card" icon={<CloseIcon />} />
              </Dialog.Close>
            </div>

            <div className={styles.scroll}>
              {status.kind === "error" && (
                <div role="alert" className={styles.alert}>
                  <p>{status.message}</p>
                  {status.canRetry && (
                    <Button variant="secondary" className={styles.retry} onClick={flush}>
                      Tentar de novo
                    </Button>
                  )}
                </div>
              )}

              {failure && (
                <div role="alert" className={styles.alert}>
                  <p>{failure.message}</p>
                  {failure.retry && (
                    <Button variant="secondary" className={styles.retry} onClick={failure.retry}>
                      Tentar de novo
                    </Button>
                  )}
                </div>
              )}

              {/* data-step decide, no CSS, a parte visível até 1023px. */}
              <div ref={gridRef} className={styles.grid} data-step={step}>
                <div
                  tabIndex={-1}
                  role="group"
                  aria-label="Descrição"
                  className={styles.main}
                >
                  <TextField
                    ref={titleRef}
                    label={
                      <>
                        Título <span className={styles.required}>(obrigatório)</span>
                      </>
                    }
                    placeholder="Ex: Método de Pagamento"
                    autoComplete="off"
                    required
                    maxLength={CARD_TITLE_MAX}
                    className={styles.title}
                    value={draft.title}
                    error={titleError}
                    onChange={(event) => {
                      setTitleTouched(true);
                      change({ title: event.target.value });
                    }}
                    onBlur={commit}
                  />
                  <div className={styles.description}>
                    <TextArea
                      ref={fitTextArea}
                      label="Descrição"
                      placeholder="Ex: Criar a tela de pagamento com Pix, cartão e boleto. No boleto, avisar que o pagamento está pendente."
                      maxLength={CARD_DESCRIPTION_MAX}
                      className={styles.text}
                      describedBy={counterId}
                      value={draft.description}
                      onChange={(event) => {
                        change({ description: event.target.value });
                        fitTextArea(event.target);
                      }}
                      onBlur={commit}
                    />
                    <CharCounter
                      id={counterId}
                      value={draft.description.length}
                      max={CARD_DESCRIPTION_MAX}
                    />
                  </div>
                </div>

                <div
                  tabIndex={-1}
                  role="group"
                  aria-label="Detalhes"
                  className={styles.side}
                >
                  <p className={styles.readTitle}>{title}</p>
                  <CardComplete card={card} onChange={onComplete} />
                  <CardDetails
                    draft={draft}
                    createdAt={card?.createdAt}
                    onChange={change}
                    onCommit={commit}
                  />
                  {card && (
                    <Button
                      variant="ghost"
                      icon={<ArchiveIcon />}
                      className={styles.archive}
                      onClick={archive}
                    >
                      Arquivar card
                    </Button>
                  )}
                </div>

                <div
                  tabIndex={-1}
                  role="group"
                  aria-label="Checklists"
                  className={`${styles.part} ${styles.checklists}`}
                >
                  <p className={styles.readTitle}>{title}</p>
                  <h3 className={styles.partTitle}>Checklists</h3>
                  {exists && <Checklists parts={parts} />}
                </div>

                <div
                  tabIndex={-1}
                  role="group"
                  aria-label="Imagens"
                  className={`${styles.part} ${styles.images}`}
                >
                  <p className={styles.readTitle}>{title}</p>
                  <h3 className={styles.partTitle}>Imagens</h3>
                  {exists && <ImageGallery parts={parts} />}
                </div>

                <div
                  tabIndex={-1}
                  role="group"
                  aria-label="Comentários"
                  className={`${styles.part} ${styles.comments}`}
                >
                  <p className={styles.readTitle}>{title}</p>
                  <h3 className={styles.partTitle}>Comentários</h3>
                  {exists && <Comments parts={parts} />}
                </div>

                <div className={styles.picker}>
                  {/* "Detalhes" está sempre à direita nesta largura: não entra na lista. */}
                  <CardViewPicker
                    views={[
                      { step: DESCRIPTION, label: STEPS[DESCRIPTION] },
                      {
                        step: CHECKLISTS,
                        label: STEPS[CHECKLISTS],
                        count: items.length > 0 && `${countDone(items)}/${items.length}`,
                      },
                      {
                        step: IMAGES,
                        label: STEPS[IMAGES],
                        count: parts.images.length > 0 && parts.images.length,
                      },
                      {
                        step: COMMENTS,
                        label: STEPS[COMMENTS],
                        count: parts.comments.length > 0 && parts.comments.length,
                      },
                    ]}
                    value={step === DETAILS ? DESCRIPTION : step}
                    onChange={setStep}
                    disabled={locked}
                  />
                </div>
              </div>
            </div>

            <CardSteps
              steps={STEPS}
              value={step}
              onChange={goTo}
              canAdvance={!locked}
            />
            <ToastOutlet />
          </Dialog.Content>
        </Dialog.Overlay>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

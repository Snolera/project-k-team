import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, vi } from "vitest";
import { mockCardParts } from "@/test-utils/fakeCardParts";

const actions = vi.hoisted(() =>
  Object.fromEntries(
    [
      "copyChecklists",
      "createChecklist",
      "renameChecklist",
      "deleteChecklist",
      "createItem",
      "createItems",
      "restoreItem",
      "updateItem",
      "setItemDone",
      "deleteItem",
    ].map((name) => [name, vi.fn()]),
  ),
);
vi.mock("@/actions/checklists", () => actions);
vi.mock("@/actions/comments", () => ({}));
vi.mock("@/actions/attachments", () => ({}));
vi.mock("@/actions/cards", () => ({}));
vi.mock("@/actions/columns", () => ({}));
vi.mock("next/navigation", async (original) => ({
  ...(await original()),
  useSearchParams: (await import("@/test-utils/fakeSearchParams")).useSearchParams,
}));

const { default: Board } = await import("@/components/kanban/Board/Board");

const REFUSED = { error: "Não foi possível salvar agora. Tente de novo.", canRetry: true };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const card = {
  id: "k1",
  title: "Pix",
  description: "",
  priority: "media",
  dueDate: null,
  completedAt: null,
  createdAt: "2026-12-19T15:00:00Z",
  checklistDone: 1,
  checklistTotal: 2,
  imageCount: 0,
};
const board = {
  id: "b1",
  name: "Loja",
  context: "venda",
  columns: [{ id: "c1", name: "Em Produção", totalCards: 1, cards: [card] }],
};
const LIST = {
  id: "l1",
  title: "Publicar",
  position: 0,
  items: [
    { id: "i1", content: "Testar", position: 0, done: true },
    { id: "i2", content: "Revisar", position: 1, done: false },
  ],
};
const IDS = { boardId: "b1", checklistId: "l1" };

let user;

beforeEach(() => {
  user = userEvent.setup();
  Object.values(actions).forEach((action) => action.mockReset().mockResolvedValue({ ok: true }));
  mockCardParts([LIST]);
  window.history.replaceState(null, "", "/quadros/b1?card=k1");
});

const part = () => screen.getByRole("group", { name: "Checklists" });
const open = async () => {
  render(<Board board={board} />);
  await screen.findByRole("checkbox", { name: "Testar" });
};
const itemMenu = async (name, option) => {
  await user.click(screen.getByRole("button", { name: `Menu do item: ${name}` }));
  await user.click(await screen.findByRole("menuitem", { name: option }));
};
const listMenu = async (option) => {
  await user.click(screen.getByRole("button", { name: "Menu do checklist Publicar" }));
  await user.click(await screen.findByRole("menuitem", { name: option }));
};
const itemNames = () =>
  within(part()).getAllByRole("checkbox").map((box) => box.closest("label").textContent);

describe("carregar", () => {
  it("lê ao abrir o card e mostra os itens e o progresso", async () => {
    const fetchMock = mockCardParts([LIST]);
    await open();

    expect(fetchMock).toHaveBeenCalledWith("/quadros/b1/cards/k1", expect.anything());
    expect(screen.getByRole("checkbox", { name: "Testar" })).toBeChecked();
    expect(screen.getByRole("checkbox", { name: "Revisar" })).not.toBeChecked();
    expect(screen.getByRole("progressbar", { name: "Progresso de Publicar" })).toHaveAttribute(
      "aria-valuetext",
      "1 de 2",
    );
  });

  it("se falhar, explica e tenta de novo", async () => {
    mockCardParts([], { ok: false, status: 500 });
    render(<Board board={board} />);
    const alert = await screen.findByText(/Não foi possível carregar os checklists/);

    mockCardParts([LIST]);
    await user.click(within(alert.parentElement).getByRole("button", { name: "Tentar de novo" }));
    expect(await screen.findByRole("checkbox", { name: "Testar" })).toBeInTheDocument();
  });

  it("sessão expirada não vira lista vazia", async () => {
    mockCardParts([], { redirected: true });
    render(<Board board={board} />);

    expect(await screen.findByText(/Sua sessão expirou.*checklists/)).toBeInTheDocument();
    expect(screen.queryByText("Nenhum checklist ainda")).not.toBeInTheDocument();
  });
});

describe("marcar", () => {
  it("aparece na hora e grava o valor final", async () => {
    let respond;
    actions.setItemDone.mockReturnValue(new Promise((resolve) => (respond = resolve)));
    await open();

    await user.click(screen.getByRole("checkbox", { name: "Revisar" }));
    expect(screen.getByRole("checkbox", { name: "Revisar" })).toBeChecked();
    expect(within(part()).getByText("2 de 2, completo")).toBeInTheDocument();
    expect(actions.setItemDone).toHaveBeenCalledWith({ ...IDS, itemId: "i2", done: true });
    respond({ ok: true });
  });

  it("se falhar, volta, avisa dentro do card e repete", async () => {
    actions.setItemDone.mockResolvedValueOnce(REFUSED);
    await open();

    await user.click(screen.getByRole("checkbox", { name: "Revisar" }));
    const retry = await within(screen.getByRole("dialog")).findByRole("button", {
      name: "Tentar de novo",
    });
    expect(screen.getByRole("checkbox", { name: "Revisar" })).not.toBeChecked();

    await user.click(retry);
    await waitFor(() => expect(screen.getByRole("checkbox", { name: "Revisar" })).toBeChecked());
    expect(screen.getByRole("dialog", { name: "Pix" })).toBeInTheDocument();
  });

  it("marcar e desmarcar com as duas gravações falhando volta ao que está no banco", async () => {
    actions.setItemDone.mockResolvedValue(REFUSED);
    await open();

    const box = screen.getByRole("checkbox", { name: "Revisar" });
    await user.dblClick(box);
    await screen.findByRole("button", { name: "Tentar de novo" });
    expect(box).not.toBeChecked();
  });
});

describe("itens", () => {
  it("adiciona com Enter, limpa o campo e continua nele", async () => {
    actions.createItem.mockResolvedValue({ ok: true, position: 2 });
    await open();

    await user.click(screen.getByRole("button", { name: "Adicionar item em Publicar" }));
    const field = screen.getByRole("textbox", { name: "Novo item" });
    expect(field).toHaveFocus();
    await user.type(field, " Avisar o cliente {Enter}");

    await waitFor(() => expect(itemNames()).toEqual(["Testar", "Revisar", "Avisar o cliente"]));
    expect(actions.createItem).toHaveBeenCalledWith({
      ...IDS,
      itemId: expect.stringMatching(UUID),
      content: "Avisar o cliente",
    });
    expect(field).toHaveValue("");
    expect(field).toHaveFocus();
  });

  it("repetir depois de uma falha usa o mesmo id; outro texto usa outro", async () => {
    actions.createItem.mockResolvedValue(REFUSED);
    await open();
    await user.click(screen.getByRole("button", { name: "Adicionar item em Publicar" }));
    const field = screen.getByRole("textbox", { name: "Novo item" });

    await user.type(field, "A{Enter}");
    expect(await screen.findByText(REFUSED.error)).toBeInTheDocument();
    expect(field).toHaveValue("A");
    await user.type(field, "{Enter}");
    await user.type(field, "B{Enter}");

    const [first, second, third] = actions.createItem.mock.calls.map(([input]) => input.itemId);
    expect(second).toBe(first);
    expect(third).not.toBe(first);
  });

  it("texto vazio não é enviado", async () => {
    await open();
    await user.click(screen.getByRole("button", { name: "Adicionar item em Publicar" }));
    await user.keyboard("  {Enter}");

    expect(screen.getByText("Digite o texto do item")).toBeInTheDocument();
    expect(actions.createItem).not.toHaveBeenCalled();
  });

  it("edita no lugar com Enter e devolve o foco ao menu do item", async () => {
    await open();
    await itemMenu("Revisar", "Editar");
    const field = screen.getByRole("textbox", { name: "Editar item" });
    await waitFor(() => expect(field).toHaveFocus());

    await user.clear(field);
    await user.type(field, "Revisar tudo{Enter}");

    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Menu do item: Revisar tudo" })).toHaveFocus(),
    );
    expect(actions.updateItem).toHaveBeenCalledWith({
      ...IDS,
      itemId: "i2",
      content: "Revisar tudo",
    });
  });

  it("Esc cancela só a edição: o card continua aberto", async () => {
    await open();
    await itemMenu("Revisar", "Editar");
    await user.type(screen.getByRole("textbox", { name: "Editar item" }), " x{Escape}");

    expect(await screen.findByRole("checkbox", { name: "Revisar" })).toBeInTheDocument();
    expect(screen.getByRole("dialog", { name: "Pix" })).toBeInTheDocument();
    expect(actions.updateItem).not.toHaveBeenCalled();
  });

  it("exclui na hora, passa o foco ao próximo e Desfazer devolve igual, com o card aberto", async () => {
    await open();
    await itemMenu("Testar", "Excluir");

    expect(itemNames()).toEqual(["Revisar"]);
    expect(screen.getByRole("button", { name: "Menu do item: Revisar" })).toHaveFocus();

    await user.click(
      await within(screen.getByRole("dialog")).findByRole("button", { name: "Desfazer" }),
    );
    await waitFor(() => expect(itemNames()).toEqual(["Testar", "Revisar"]));
    expect(actions.restoreItem).toHaveBeenCalledWith({
      ...IDS,
      itemId: "i1",
      content: "Testar",
      position: 0,
      done: true,
    });
    expect(screen.getByRole("button", { name: "Menu do item: Testar" })).toHaveFocus();
    expect(screen.getByRole("dialog", { name: "Pix" })).toBeInTheDocument();
  });

  it("se a exclusão falhar, o item volta", async () => {
    actions.deleteItem.mockResolvedValue(REFUSED);
    await open();
    await itemMenu("Testar", "Excluir");

    await waitFor(() => expect(itemNames()).toEqual(["Testar", "Revisar"]));
    expect(screen.queryByRole("button", { name: "Desfazer" })).not.toBeInTheDocument();
  });
});

describe("item em massa", () => {
  const openBulk = async () => {
    await open();
    await user.click(screen.getByRole("button", { name: "Item em massa em Publicar" }));
    return screen.getByRole("textbox", { name: "Itens em massa" });
  };

  it("cada linha vira um item, sem os símbolos, e o foco volta ao botão", async () => {
    actions.createItems.mockResolvedValue({ ok: true, position: 2 });
    const field = await openBulk();
    expect(field).toHaveFocus();
    await user.paste('- [ ] Todo ponto tem marca\n\n# "Não faz na v1" está preenchido\n[x] Pronto');
    await user.click(screen.getByRole("button", { name: "Adicionar 3 itens" }));

    await waitFor(() =>
      expect(itemNames()).toEqual([
        "Testar",
        "Revisar",
        "Todo ponto tem marca",
        '"Não faz na v1" está preenchido',
        "Pronto",
      ]),
    );
    const itemId = expect.stringMatching(UUID);
    expect(actions.createItems).toHaveBeenCalledExactlyOnceWith({
      ...IDS,
      items: [
        { itemId, content: "Todo ponto tem marca", done: false },
        { itemId, content: '"Não faz na v1" está preenchido', done: false },
        { itemId, content: "Pronto", done: true },
      ],
    });
    expect(screen.getByRole("checkbox", { name: "Pronto" })).toBeChecked();
    expect(screen.getByText("3 itens adicionados.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Item em massa em Publicar" })).toHaveFocus();
  });

  it("se falhar, mantém o texto; repetir usa os mesmos ids", async () => {
    actions.createItems.mockResolvedValueOnce(REFUSED).mockResolvedValue({ ok: true, position: 2 });
    const field = await openBulk();
    await user.paste("A\nB");
    await user.click(screen.getByRole("button", { name: "Adicionar 2 itens" }));
    expect(await screen.findByText(REFUSED.error)).toBeInTheDocument();
    expect(field).toHaveValue("A\nB");
    expect(itemNames()).toEqual(["Testar", "Revisar"]);

    await user.click(screen.getByRole("button", { name: "Adicionar 2 itens" }));
    await waitFor(() => expect(itemNames()).toEqual(["Testar", "Revisar", "A", "B"]));
    const [first, second] = actions.createItems.mock.calls.map(([input]) => input.items);
    expect(second).toEqual(first);
    expect(first[0].itemId).not.toBe(first[1].itemId);
  });

  it("vazio ou com linha longa demais não é enviado", async () => {
    const field = await openBulk();
    await user.click(screen.getByRole("button", { name: "Adicionar itens" }));
    expect(screen.getByText("Digite pelo menos um item")).toBeInTheDocument();

    await user.click(field);
    await user.paste(`A\n${"b".repeat(301)}`);
    await user.click(screen.getByRole("button", { name: "Adicionar 2 itens" }));
    expect(screen.getByText(/A linha 2 .* Use até 300/)).toBeInTheDocument();
    expect(field).toHaveFocus();
    expect(actions.createItems).not.toHaveBeenCalled();
  });

  it("Esc não perde a lista digitada; com o campo vazio, fecha só o formulário", async () => {
    const field = await openBulk();
    await user.type(field, "A{Enter}B{Escape}");
    expect(field).toHaveValue("A\nB");

    await user.clear(field);
    await user.keyboard("{Escape}");
    expect(screen.getByRole("button", { name: "Item em massa em Publicar" })).toHaveFocus();
    expect(screen.getByRole("dialog", { name: "Pix" })).toBeInTheDocument();
  });
});

describe("checklists", () => {
  it("cria pela janela e leva o foco ao Adicionar item", async () => {
    mockCardParts([]);
    actions.createChecklist.mockResolvedValue({ ok: true, position: 0 });
    render(<Board board={board} />);
    await screen.findByText("Nenhum checklist ainda");

    await user.click(screen.getByRole("button", { name: "Adicionar checklist" }));
    await user.type(await screen.findByLabelText("Título do checklist"), "Antes{Enter}");

    expect(await screen.findByRole("heading", { name: "Antes" })).toBeInTheDocument();
    expect(actions.createChecklist).toHaveBeenCalledWith({
      boardId: "b1",
      cardId: "k1",
      checklistId: expect.stringMatching(UUID),
      title: "Antes",
    });
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Adicionar item em Antes" })).toHaveFocus(),
    );
  });

  it("renomeia, e título vazio não é enviado", async () => {
    await open();
    await listMenu("Renomear");
    const field = await screen.findByLabelText("Título do checklist");
    expect(field).toHaveValue("Publicar");

    await user.clear(field);
    await user.keyboard("{Enter}");
    expect(screen.getByText("Digite o título do checklist")).toBeInTheDocument();

    await user.type(field, "Lançar{Enter}");
    expect(await screen.findByRole("heading", { name: "Lançar" })).toBeInTheDocument();
    expect(actions.renameChecklist).toHaveBeenCalledTimes(1);
  });

  it("excluir pede confirmação com a quantidade e só some depois da resposta", async () => {
    actions.deleteChecklist.mockResolvedValueOnce(REFUSED);
    await open();
    await listMenu("Excluir");

    const confirm = await screen.findByRole("alertdialog", { name: 'Excluir "Publicar"?' });
    expect(confirm).toHaveAccessibleDescription(/2 itens/);
    await user.click(within(confirm).getByRole("button", { name: "Excluir checklist" }));
    expect(await within(confirm).findByText(REFUSED.error)).toBeInTheDocument();

    await user.click(within(confirm).getByRole("button", { name: "Excluir checklist" }));
    expect(await screen.findByText("Nenhum checklist ainda")).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Adicionar checklist" })).toHaveFocus(),
    );
  });
});

describe("copiar de outro card", () => {
  const SOURCES = [
    {
      id: "k2",
      title: "Site da Padária",
      boardName: "Vendas",
      archived: true,
      checklists: [
        { id: "s1", title: "Briefing", itemCount: 1 },
        { id: "s2", title: "Design", itemCount: 5 },
      ],
    },
    {
      id: "k3",
      title: "Blog",
      boardName: "Estudos",
      archived: false,
      checklists: [{ id: "s3", title: "Textos", itemCount: 2 }],
    },
  ];
  const COPIED = {
    ok: true,
    checklists: [
      {
        id: "n1",
        title: "Briefing",
        position: 1,
        items: [{ id: "x1", content: "Logo", position: 0, done: false }],
      },
    ],
  };

  // O card e a lista de origens vêm de rotas diferentes.
  function mockSources(cards, { ok = true } = {}) {
    const json = async () => structuredClone({ cards, hasMore: false });
    const readCard = mockCardParts([LIST]);
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url, options) =>
        url.endsWith("/origens")
          ? { ok, status: ok ? 200 : 500, redirected: false, json }
          : readCard(url, options),
      ),
    );
  }

  const openCopy = async () => {
    await open();
    await user.click(screen.getByRole("button", { name: "Copiar de outro card" }));
    return screen.findByRole("dialog", { name: "Copiar de outro card" });
  };

  it("busca sem acento, já traz tudo marcado e copia só o que ficou", async () => {
    mockSources(SOURCES);
    actions.copyChecklists.mockResolvedValue(COPIED);
    await openCopy();

    await user.type(await screen.findByRole("searchbox", { name: "Buscar card" }), "padaria");
    expect(screen.queryByRole("button", { name: /Blog/ })).not.toBeInTheDocument();
    await user.click(
      screen.getByRole("button", { name: /Vendas · Arquivado · 2 checklists, 6 itens/ }),
    );

    expect(screen.getByRole("group", { name: "Checklists de Site da Padária" })).toHaveFocus();
    expect(screen.getByRole("checkbox", { name: "Briefing (1 item)" })).toBeChecked();
    await user.click(screen.getByRole("checkbox", { name: "Design (5 itens)" }));
    await user.click(screen.getByRole("button", { name: "Copiar 1 checklist" }));

    expect(await screen.findByRole("heading", { name: "Briefing" })).toBeInTheDocument();
    expect(actions.copyChecklists).toHaveBeenCalledExactlyOnceWith({
      boardId: "b1",
      cardId: "k1",
      copies: [{ sourceId: "s1", checklistId: expect.stringMatching(UUID) }],
    });
    expect(itemNames()).toEqual(["Testar", "Revisar", "Logo"]);
    expect(screen.getByText("1 checklist copiado.")).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Copiar de outro card" })).toHaveFocus(),
    );
  });

  it("se falhar, mantém a escolha; repetir usa os mesmos ids", async () => {
    mockSources(SOURCES);
    actions.copyChecklists.mockResolvedValueOnce(REFUSED).mockResolvedValue(COPIED);
    await openCopy();
    await user.click(await screen.findByRole("button", { name: /Site da Padária/ }));

    await user.click(screen.getByRole("button", { name: "Copiar 2 checklists" }));
    expect(await screen.findByText(REFUSED.error)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Copiar 2 checklists" }));

    await screen.findByRole("heading", { name: "Briefing" });
    const [first, second] = actions.copyChecklists.mock.calls.map(([input]) => input);
    expect(second).toEqual(first);
  });

  it("sem nenhum escolhido, explica; dá para voltar e trocar de card", async () => {
    mockSources(SOURCES);
    await openCopy();
    await user.click(await screen.findByRole("button", { name: /Blog/ }));
    await user.click(screen.getByRole("checkbox", { name: "Textos (2 itens)" }));
    await user.click(screen.getByRole("button", { name: "Copiar" }));
    expect(screen.getByText("Escolha pelo menos um checklist")).toBeInTheDocument();
    expect(actions.copyChecklists).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "Escolher outro card" }));
    const search = screen.getByRole("searchbox", { name: "Buscar card" });
    expect(search).toHaveFocus();
    await user.type(search, "nada disso");
    expect(screen.getByText(/Nenhum card encontrado/)).toBeInTheDocument();
  });

  it("explica quando não há de onde copiar e quando a leitura falha", async () => {
    mockSources([], { ok: false });
    const dialog = await openCopy();
    expect(
      await within(dialog).findByText(/Não foi possível carregar os cards/),
    ).toBeInTheDocument();

    mockSources([]);
    await user.click(within(dialog).getByRole("button", { name: "Tentar de novo" }));
    expect(await within(dialog).findByText(/Nenhum outro card tem checklist/)).toBeInTheDocument();
  });
});

it("Mostrar troca a parte no computador e devolve o foco ao botão", async () => {
  await open();
  await user.click(screen.getByRole("button", { name: "Mostrar: Descrição" }));
  await user.click(await screen.findByRole("menuitem", { name: /Checklists/ }));

  const button = await screen.findByRole("button", { name: "Mostrar: Checklists" });
  await waitFor(() => expect(button).toHaveFocus());
});

import { ATTACHMENTS_BUCKET } from "./attachments";

// Arquivos de imagem dos cards no Storage. Só para o servidor.
// Caminho: <user_id>/<card_id>/<uuid>.<ext>

// Validade do link de cada imagem. O bucket é privado: sem o link, ninguém abre o arquivo.
export const SIGNED_URL_SECONDS = 60 * 60;

// O Storage lista e apaga até 1000 arquivos por pedido.
const PAGE_SIZE = 1000;

async function listNames(bucket, folder) {
  const names = [];
  let page;
  do {
    const { data, error } = await bucket.list(folder, { limit: PAGE_SIZE, offset: names.length });
    if (error) throw error;
    page = data;
    names.push(...page.map(({ name }) => name));
  } while (page.length === PAGE_SIZE);
  return names;
}

// Por quê: o Storage não dá erro para o arquivo que deixou de apagar, só não o devolve.
// Seguir adiante apagaria o registro e deixaria a imagem perdida lá.
const filesLeft = () =>
  Object.assign(new Error("Sobraram arquivos no Storage"), { code: "files_left" });

// Apaga um arquivo. Se ele já não existia, também é sucesso: repetir é seguro.
export async function removeFile(bucket, path) {
  const { data, error } = await bucket.remove([path]);
  if (error) throw error;
  if (data.length > 0) return;

  const slash = path.lastIndexOf("/");
  const names = await listNames(bucket, path.slice(0, slash));
  if (names.includes(path.slice(slash + 1))) throw filesLeft();
}

async function emptyFolder(bucket, folder) {
  const names = await listNames(bucket, folder);
  for (let start = 0; start < names.length; start += PAGE_SIZE) {
    const paths = names.slice(start, start + PAGE_SIZE).map((name) => `${folder}/${name}`);
    const { data, error } = await bucket.remove(paths);
    if (error) throw error;
    if (data.length < paths.length) throw filesLeft();
  }
}

// RN08: apaga todos os arquivos destes cards. Lança erro se algum ficar; repetir é seguro.
// Olha a pasta, e não a tabela attachments: um envio interrompido deixa arquivo sem registro.
export async function removeCardFiles(supabase, { userId, cardIds }) {
  if (cardIds.length === 0) return;
  const bucket = supabase.storage.from(ATTACHMENTS_BUCKET);
  // A maioria dos cards não tem imagem: só entra nas pastas que existem.
  const folders = new Set(await listNames(bucket, userId));
  for (const cardId of cardIds) {
    if (folders.has(cardId)) await emptyFolder(bucket, `${userId}/${cardId}`);
  }
}

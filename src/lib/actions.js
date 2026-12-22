import { unstable_rethrow } from "next/navigation";

// Chama uma Server Action fora de formulário e sempre devolve um resultado, mesmo
// quando a chamada nem chega ao servidor.
export async function callAction(action, input) {
  try {
    return await action(input);
  } catch (error) {
    try {
      unstable_rethrow(error);
    } catch {
      // Sessão expirada: a action redireciona, e o Next já está indo para o login.
      return { error: "Sua sessão expirou. Entre de novo para salvar." };
    }
    return {
      error: "Não foi possível salvar. Confira sua conexão e tente de novo.",
      canRetry: true,
    };
  }
}

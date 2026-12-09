/** Erro de regra de negócio, com mensagem pronta para mostrar ao usuário. */
export class DomainError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly httpStatus = 422,
  ) {
    super(message);
    this.name = 'DomainError';
  }
}

export const notFound = (what = 'Pedido') => new DomainError('not_found', `${what} não encontrado.`, 404);

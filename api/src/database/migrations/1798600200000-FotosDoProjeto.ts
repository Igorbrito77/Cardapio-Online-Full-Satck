import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Nome do alimento, arquivo em `front-end/public/fotos/` e endereço que veio nos dados iniciais. */
const FOTOS: [nome: string, arquivo: string, original: string][] = [
  [
    'Frango grelhado',
    'frango-grelhado',
    'https://www.oitedi.com.br/_next/image?url=https%3A%2F%2Ftedi-production.s3.amazonaws.com%2Fcooking_recipes%2Ffood_description%2F9ba0d1f77f5244113cc7503ac636d459e90e8143.png&w=1080&q=70',
  ],
  [
    'Lasanha',
    'lasanha',
    'https://guiadacozinha.com.br/wp-content/uploads/2014/01/lasanha-bolonhesa-na-pressao.jpg',
  ],
  [
    'Carne de panela',
    'carne-de-panela',
    'https://paolacarosella.com.br/cms/wp-content/uploads/2024/01/107_Carne-de-panela-scaled.jpg',
  ],
  [
    'Peixe frito',
    'peixe-frito',
    'https://canaldareceita.com.br/wp-content/uploads/2025/04/File-de-Peixe-Frito-1200x900.jpg',
  ],
  [
    'Arroz',
    'arroz',
    'https://p2.trrsf.com/image/fget/cf/1200/1200/middle/images.terra.com/2021/02/04/1572294240-aprenda-como-fazer-um-arroz-dos-deuses-fonte-pinterest-500x500.jpg',
  ],
  [
    'Feijão',
    'feijao',
    'https://essareceitafunciona.com.br/wp-content/uploads/2023/04/Como-fazer-feijao-preto-Essa-Receita-Funciona-8-500x375.jpg',
  ],
  [
    'Macarrão',
    'macarrao',
    'https://images.ecycle.com.br/wp-content/uploads/2023/08/16115133/pexels-engin-akyurt-1437267-scaled.jpg.webp',
  ],
  [
    'Purê de batata',
    'pure-de-batata',
    'https://www.receiteria.com.br/wp-content/uploads/pure-de-batata-com-maionese-01.jpg',
  ],
  [
    'Suco de Maracujá',
    'suco-de-maracuja',
    'https://receitadaboa.com.br/wp-content/uploads/2024/08/fresh-passionfruit-smoothie-macro-shot.jpg',
  ],
  [
    'Suco de Uva',
    'suco-de-uva',
    'https://wx.mlcdn.com.br/ponzi/production/portaldalu/58836.jpg',
  ],
  [
    'Coca-Cola',
    'coca-cola',
    'https://carrefourbrfood.vtexassets.com/arquivos/ids/190162/501530_10.jpg?v=637272422019430000',
  ],
  [
    'Guaracamp',
    'guaracamp',
    'https://down-br.img.susercontent.com/file/br-11134207-7r98o-lrc8uv7tm9t027',
  ],
  [
    'Bolo no pote',
    'bolo-no-pote',
    'https://lh5.googleusercontent.com/proxy/Wsp3m6TZ3eISDto9hQziS9ewGGKWu0wt_8XDbjHRfZrUEuIAxdb8ychucrjuJBtdDR3-mDjsXp1SbaTsgxt9rb92yyxfHnvMQAh8oVgUTtDkW1suTVYsjFFNBZE5l55UJ33ySQ',
  ],
  [
    'Pavê de Bis',
    'pave-de-bis',
    'https://www.padariapampulha.com.br/wp-content/uploads/2023/10/Pave-de-bis.png',
  ],
  [
    'Sundae de Morango',
    'sundae-de-morango',
    'https://larissajanuario.com.br/wp-content/uploads/2023/02/sundae.jpg',
  ],
  [
    'Açaí na tigela',
    'acai-na-tigela',
    'https://alergiazero.blog/wp-content/uploads/2023/02/20230301_1614257e26136777551617747967.jpg',
  ],
];

const doProjeto = (arquivo: string) => `/fotos/${arquivo}.jpg`;

/** Troca os links de outros sites pelas fotos do projeto (spec 002). Foto que alguém já mudou fica como está. */
export class FotosDoProjeto1798600200000 implements MigrationInterface {
  name = 'FotosDoProjeto1798600200000';

  async up(queryRunner: QueryRunner): Promise<void> {
    for (const [nome, arquivo, original] of FOTOS) {
      await trocar(queryRunner, nome, original, doProjeto(arquivo));
    }
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    for (const [nome, arquivo, original] of FOTOS) {
      await trocar(queryRunner, nome, doProjeto(arquivo), original);
    }
  }
}

async function trocar(
  queryRunner: QueryRunner,
  nome: string,
  de: string,
  para: string,
): Promise<void> {
  await queryRunner.query(
    `UPDATE alimento SET url = $1 WHERE nome = $2 AND url = $3`,
    [para, nome, de],
  );
}

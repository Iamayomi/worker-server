import { Module } from "@nestjs/common";
import { CreateArticleUseCase } from "./use-cases/create-article.usecase";
import { UpdateArticleUseCase } from "./use-cases/update-article.usecase";
import { DeleteArticleUseCase } from "./use-cases/delete-article.usecase";
import { GetArticleUseCase } from "./use-cases/get-article.usecase";
import { GetArticleByIdUseCase } from "./use-cases/get-article-by-id.usecase";
import { ListArticlesUseCase } from "./use-cases/list-articles.usecase";
import { CreatePageUseCase } from "./use-cases/create-page.usecase";
import { UpdatePageUseCase } from "./use-cases/update-page.usecase";
import { DeletePageUseCase } from "./use-cases/delete-page.usecase";
import { GetPageUseCase } from "./use-cases/get-page.usecase";
import { GetPageByIdUseCase } from "./use-cases/get-page-by-id.usecase";
import { ListPagesUseCase } from "./use-cases/list-pages.usecase";

const useCases = [
  CreateArticleUseCase,
  UpdateArticleUseCase,
  DeleteArticleUseCase,
  GetArticleUseCase,
  GetArticleByIdUseCase,
  ListArticlesUseCase,
  CreatePageUseCase,
  UpdatePageUseCase,
  DeletePageUseCase,
  GetPageUseCase,
  GetPageByIdUseCase,
  ListPagesUseCase,
];

@Module({
  providers: [...useCases],
  exports: [...useCases],
})
export class ContentModule {}

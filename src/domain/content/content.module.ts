import { Module } from "@nestjs/common";
import { CreatePostUseCase } from "./use-cases/create-post.usecase";
import { UpdatePostUseCase } from "./use-cases/update-post.usecase";
import { DeletePostUseCase } from "./use-cases/delete-post.usecase";
import { GetPostUseCase } from "./use-cases/get-post.usecase";
import { GetPostByIdUseCase } from "./use-cases/get-post-by-id.usecase";
import { ListPostsUseCase } from "./use-cases/list-posts.usecase";
import { CreatePageUseCase } from "./use-cases/create-page.usecase";
import { UpdatePageUseCase } from "./use-cases/update-page.usecase";
import { DeletePageUseCase } from "./use-cases/delete-page.usecase";
import { GetPageUseCase } from "./use-cases/get-page.usecase";
import { GetPageByIdUseCase } from "./use-cases/get-page-by-id.usecase";
import { ListPagesUseCase } from "./use-cases/list-pages.usecase";

const useCases = [
  CreatePostUseCase,
  UpdatePostUseCase,
  DeletePostUseCase,
  GetPostUseCase,
  GetPostByIdUseCase,
  ListPostsUseCase,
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

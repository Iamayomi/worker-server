import { Module } from "@nestjs/common";
import { ReviewClientVerificationUseCase } from "./use-cases/review-client-verification.usecase";

const useCases = [ReviewClientVerificationUseCase];

@Module({
  providers: [...useCases],
  exports: [...useCases],
})
export class ClientProfileModule {}

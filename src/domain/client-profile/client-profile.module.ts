import { Module } from "@nestjs/common";
import { ReviewClientVerificationUseCase } from "./use-cases/review-client-verification.usecase";
import { GetClientProfileUseCase } from "./use-cases/get-client-profile.usecase";
import { UpdateClientProfileUseCase } from "./use-cases/update-client-profile.usecase";
import { GetClientProfileByIdUseCase } from "./use-cases/get-client-profile-by-id.usecase";

const useCases = [
  ReviewClientVerificationUseCase,
  GetClientProfileUseCase,
  UpdateClientProfileUseCase,
  GetClientProfileByIdUseCase,
];

@Module({
  providers: [...useCases],
  exports: [...useCases],
})
export class ClientProfileModule {}

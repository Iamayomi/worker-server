import { Injectable, OnModuleInit } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { DeviceTokenRepository } from "../database/device-token/device-token.repository";
import { EnvironmentConfig } from "@/config";
import { initializeApp, cert } from "firebase-admin";
import { getMessaging, MulticastMessage } from "firebase-admin/messaging";
import { PushNotificationPayload } from "./interface/notification.interface";

export { PushNotificationPayload } from "./interface/notification.interface";

@Injectable()
export class PushNotificationService implements OnModuleInit {
  private readonly logger = new StructuredLogger(PushNotificationService.name);
  private initialized = false;

  constructor(
    private readonly configService: ConfigService<EnvironmentConfig, true>,
    private readonly deviceTokenRepo: DeviceTokenRepository,
  ) {}

  onModuleInit(): void {
    const firebaseConfig = this.configService.get("firebase", { infer: true });
    if (
      firebaseConfig?.project_id &&
      firebaseConfig?.client_email &&
      firebaseConfig?.private_key
    ) {
      try {
        initializeApp({
          credential: cert({
            projectId: firebaseConfig.project_id,
            clientEmail: firebaseConfig.client_email,
            privateKey: firebaseConfig.private_key,
          }),
        });
        this.initialized = true;
        this.logger.info("Firebase Admin SDK initialized successfully");
      } catch (error) {
        this.logger.error("Failed to initialize Firebase Admin SDK", {
          error: error instanceof Error ? error.message : "Unknown error",
        });
      }
    } else {
      this.logger.warn(
        "Firebase credentials not configured — push notifications disabled",
      );
    }
  }

  async send(payload: PushNotificationPayload): Promise<boolean> {
    if (!this.initialized) {
      this.logger.info("Push notification skipped (Firebase not configured)", {
        userId: payload.userId,
        title: payload.title,
      });
      return false;
    }

    try {
      const tokens = await this.deviceTokenRepo.findByUserId(payload.userId);
      if (tokens.length === 0) {
        this.logger.info("No device tokens found for user", {
          userId: payload.userId,
        });
        return false;
      }

      const deviceTokens = tokens.map(t => t.token);
      const message: MulticastMessage = {
        tokens: deviceTokens,
        notification: {
          title: payload.title,
          body: payload.body,
        },
        data: payload.data as Record<string, string> | undefined,
      };

      const response = await getMessaging().sendEachForMulticast(message);

      this.logger.info("Push notification sent", {
        userId: payload.userId,
        successCount: response.successCount,
        failureCount: response.failureCount,
      });

      return response.successCount > 0;
    } catch (error) {
      this.logger.error("Failed to send push notification", {
        userId: payload.userId,
        error: error instanceof Error ? error.message : "Unknown error",
      });
      return false;
    }
  }
}

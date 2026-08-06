import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { EnvironmentConfig } from "@/config";
import { UploadedFileData, IVirusScanner, VirusScanResult } from "@/common";
import NodeClam from "clamscan";
import { Readable } from "stream";

@Injectable()
export class ClamAVService implements IVirusScanner {
  private readonly logger = new StructuredLogger(ClamAVService.name);
  private clamav: InstanceType<typeof NodeClam> | null = null;

  constructor(
    private readonly configService: ConfigService<EnvironmentConfig>,
  ) {}

  private async getClamAV(): Promise<InstanceType<typeof NodeClam>> {
    if (this.clamav) {
      return this.clamav;
    }

    const host =
      this.configService.get<string>("CLAMAV_HOST", { infer: true }) ||
      "127.0.0.1";
    const port =
      this.configService.get<number>("CLAMAV_PORT", { infer: true }) || 3310;

    this.logger.info("Connecting to ClamAV", { host, port });

    try {
      this.clamav = await new NodeClam().init({
        clamdscan: {
          host,
          port,
          timeout: 30000,
          active: true,
        },
        preference: "clamdscan",
      });

      this.logger.info("ClamAV connected", { host, port });
      return this.clamav;
    } catch (error) {
      this.logger.error(
        "Failed to connect to ClamAV",
        error instanceof Error
          ? error
          : new Error(
              typeof error === "string"
                ? error
                : (JSON.stringify(error) ?? "Unknown error"),
            ),
        { host, port },
      );
      throw error;
    }
  }

  private bufferToStream(buffer: Buffer): Readable {
    return new Readable({
      read() {
        this.push(buffer);
        this.push(null);
      },
    });
  }

  async scanBuffer(
    buffer: Buffer,
    fileName?: string,
  ): Promise<VirusScanResult> {
    try {
      const clamav = await this.getClamAV();
      const stream = this.bufferToStream(buffer);
      const result = await clamav.scanStream(stream);

      if (result.isInfected) {
        const virusName = result.viruses?.[0] || "Unknown virus";
        this.logger.warn("Virus detected", {
          file_name: fileName,
          virus: virusName,
        });
        return { clean: false, virus: virusName };
      }

      this.logger.debug("File scan clean", { file_name: fileName });
      return { clean: true };
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Scan failed";
      this.logger.error(
        "Virus scan error",
        error instanceof Error ? error : new Error(errorMessage),
      );

      const failOpen = this.configService.get<boolean>(
        "security.virus_scan.fail_open_on_unavailable",
        { infer: true },
      );
      if (failOpen) {
        this.logger.warn(
          `ClamAV unavailable (${errorMessage}) - failing open for file`,
          { file_name: fileName },
        );
        return { clean: true };
      }

      // When ClamAV is required, block the upload for security
      return { clean: false, error: errorMessage };
    }
  }

  async scanFile(file: UploadedFileData): Promise<VirusScanResult> {
    return this.scanBuffer(file.buffer, file.originalname);
  }

  async isHealthy(): Promise<boolean> {
    try {
      const clamav = await this.getClamAV();
      await clamav.ping();
      return true;
    } catch {
      return false;
    }
  }

  async getVersion(): Promise<string | null> {
    try {
      const clamav = await this.getClamAV();
      const version = await clamav.getVersion();
      return version;
    } catch {
      return null;
    }
  }
}

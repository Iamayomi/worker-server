import { ApiProperty, getSchemaPath } from "@nestjs/swagger";

export class ApiResponseDto<T> {
  @ApiProperty({ example: true })
  success!: boolean;

  @ApiProperty({ example: 200 })
  statusCode!: number;

  @ApiProperty({ example: "Success" })
  message!: string;

  @ApiProperty({ nullable: true })
  data!: T;

  @ApiProperty({ type: String, format: "date-time" })
  timestamp!: string;
}

export const apiResponseSchema = (
  dataType?: any,
  options?: { isArray?: boolean },
) => {
  const dataSchema = dataType
    ? options?.isArray
      ? { type: "array", items: { $ref: getSchemaPath(dataType) } }
      : { $ref: getSchemaPath(dataType) }
    : { type: "object" };

  return {
    allOf: [
      { $ref: getSchemaPath(ApiResponseDto) },
      { properties: { data: dataSchema } },
    ],
  };
};

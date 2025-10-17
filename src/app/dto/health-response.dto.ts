import { ApiProperty } from '@nestjs/swagger';

export class HealthResponseDto {
  @ApiProperty({
    description: 'Health status of the service',
    example: 'ok',
    type: String,
  })
  status!: string;

  @ApiProperty({
    description: 'ISO 8601 timestamp of the health check',
    example: '2025-10-17T18:30:45.123Z',
    type: String,
  })
  timestamp!: string;
}

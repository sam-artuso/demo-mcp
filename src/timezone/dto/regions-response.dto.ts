import { ApiProperty } from '@nestjs/swagger';

export class RegionsResponseDto {
  @ApiProperty({
    description: 'List of available timezone regions (e.g., America, Europe, Asia)',
    example: [
      'Africa',
      'America',
      'Antarctica',
      'Asia',
      'Atlantic',
      'Australia',
      'Europe',
      'Indian',
      'Pacific',
    ],
    type: [String],
  })
  regions!: string[];

  @ApiProperty({
    description: 'Total number of regions',
    example: 15,
    type: Number,
  })
  count!: number;
}

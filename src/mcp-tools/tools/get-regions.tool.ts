import { Injectable } from '@nestjs/common'
import { Tool } from '@rekog/mcp-nest'
import { z } from 'zod'
import { TimezoneService } from '../../timezone/timezone.service'

@Injectable()
export class GetRegionsTool {
  constructor(private readonly timezoneService: TimezoneService) {}

  @Tool({
    name: 'get_regions',
    description: 'Get a list of all available timezone regions (e.g., America, Europe, Asia)',
    parameters: z.object({}),
  })
  async execute() {
    const regions = this.timezoneService.getRegions()
    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify({
            regions,
            count: regions.length,
          }),
        },
      ],
    }
  }
}

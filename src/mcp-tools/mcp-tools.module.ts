import { Module } from '@nestjs/common'
import { TimezoneModule } from '../timezone/timezone.module'
import { GetRegionsTool } from './tools/get-regions.tool'
import { GetCitiesTool } from './tools/get-cities.tool'
import { GetTimezoneInfoTool } from './tools/get-timezone-info.tool'

@Module({
  imports: [TimezoneModule],
  providers: [GetRegionsTool, GetCitiesTool, GetTimezoneInfoTool],
  exports: [GetRegionsTool, GetCitiesTool, GetTimezoneInfoTool],
})
export class McpToolsModule {}

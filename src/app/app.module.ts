import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { TimezoneModule } from '../timezone/timezone.module';

@Module({
  imports: [TimezoneModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
